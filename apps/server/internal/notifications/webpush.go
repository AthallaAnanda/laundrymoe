package notifications

import (
	"bytes"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// ErrSubscriptionGone signals that the push service returned HTTP 404 or 410 and the subscription must be pruned.
var ErrSubscriptionGone = errors.New("push subscription expired or gone")

// VAPIDPushSender implements RFC 8292 (VAPID ES256) + RFC 8291/8188 (aes128gcm) Web Push using Go stdlib only.
type VAPIDPushSender struct {
	PublicKey  string // Base64url uncompressed 65-byte P-256 public key
	PrivateKey string // Base64url 32-byte raw P-256 private scalar
	Subject    string // e.g. mailto:ops@laundrymoe.id
	HTTPClient *http.Client
	NowFn      func() time.Time
}

func (v *VAPIDPushSender) Send(ctx context.Context, msg PushMessage) error {
	if v.PublicKey == "" || v.PrivateKey == "" {
		return fmt.Errorf("vapid keys not configured")
	}
	endpointURL, err := url.Parse(msg.Endpoint)
	if err != nil || (endpointURL.Scheme != "https" && endpointURL.Scheme != "http") || endpointURL.Host == "" {
		return fmt.Errorf("invalid push endpoint url")
	}

	payloadJSON, err := json.Marshal(map[string]string{
		"title":    msg.Title,
		"body":     msg.Body,
		"deepLink": msg.DeepLink,
	})
	if err != nil {
		return err
	}

	encrypted, err := encryptWebPushAES128GCM(payloadJSON, msg.P256DH, msg.AuthSecret)
	if err != nil {
		return fmt.Errorf("encrypt web push payload: %w", err)
	}

	now := time.Now().UTC()
	if v.NowFn != nil {
		now = v.NowFn().UTC()
	}
	audience := endpointURL.Scheme + "://" + endpointURL.Host
	jwtToken, err := signVAPIDJWT(v.PrivateKey, audience, v.Subject, now.Add(12*time.Hour))
	if err != nil {
		return fmt.Errorf("sign vapid jwt: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, msg.Endpoint, bytes.NewReader(encrypted))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", fmt.Sprintf("vapid t=%s, k=%s", jwtToken, v.PublicKey))
	req.Header.Set("Content-Encoding", "aes128gcm")
	req.Header.Set("Content-Type", "application/octet-stream")
	req.Header.Set("TTL", "86400")

	client := v.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("send web push: %w", err)
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))

	if resp.StatusCode == http.StatusNotFound || resp.StatusCode == http.StatusGone {
		return ErrSubscriptionGone
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("push service returned status %d", resp.StatusCode)
	}
	return nil
}

// encryptWebPushAES128GCM encrypts plaintext according to RFC 8291 + RFC 8188 (aes128gcm).
func encryptWebPushAES128GCM(plaintext []byte, uaPubB64, authB64 string) ([]byte, error) {
	uaPubBytes, err := decodeBase64Flexible(uaPubB64)
	if err != nil {
		return nil, fmt.Errorf("decode p256dh: %w", err)
	}
	authSecret, err := decodeBase64Flexible(authB64)
	if err != nil {
		return nil, fmt.Errorf("decode auth secret: %w", err)
	}

	uaPub, err := ecdh.P256().NewPublicKey(uaPubBytes)
	if err != nil {
		return nil, fmt.Errorf("parse subscriber p256dh: %w", err)
	}
	asPriv, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("generate ephemeral p256 key: %w", err)
	}
	asPubBytes := asPriv.PublicKey().Bytes()

	ecdhSecret, err := asPriv.ECDH(uaPub)
	if err != nil {
		return nil, fmt.Errorf("ecdh shared secret: %w", err)
	}

	// RFC 8291 §3.3: IKM derivation
	prkKey := hkdfExtract(authSecret, ecdhSecret)
	keyInfo := make([]byte, 0, len("WebPush: info\x00")+len(uaPubBytes)+len(asPubBytes))
	keyInfo = append(keyInfo, "WebPush: info\x00"...)
	keyInfo = append(keyInfo, uaPubBytes...)
	keyInfo = append(keyInfo, asPubBytes...)
	ikm := hkdfExpand(prkKey, keyInfo, 32)

	// RFC 8188: random 16-byte salt -> CEK (16B) and Nonce (12B)
	salt := make([]byte, 16)
	if _, err := io.ReadFull(rand.Reader, salt); err != nil {
		return nil, err
	}
	prk := hkdfExtract(salt, ikm)
	cek := hkdfExpand(prk, []byte("Content-Encoding: aes128gcm\x00"), 16)
	nonce := hkdfExpand(prk, []byte("Content-Encoding: nonce\x00"), 12)

	block, err := aes.NewCipher(cek)
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	// Single final record delimiter (0x02) per RFC 8188 §2
	padded := make([]byte, len(plaintext)+1)
	copy(padded, plaintext)
	padded[len(plaintext)] = 0x02
	ciphertext := gcm.Seal(nil, nonce, padded, nil)

	// Header: salt (16B) || rs (4B, 4096) || idlen (1B, 65) || asPubBytes (65B)
	var header bytes.Buffer
	header.Write(salt)
	var rs [4]byte
	binary.BigEndian.PutUint32(rs[:], 4096)
	header.Write(rs[:])
	header.WriteByte(byte(len(asPubBytes)))
	header.Write(asPubBytes)
	header.Write(ciphertext)
	return header.Bytes(), nil
}

// signVAPIDJWT creates an RFC 8292 ES256 JWT signed with the raw 32-byte P-256 VAPID private key.
func signVAPIDJWT(privB64, audience, subject string, exp time.Time) (string, error) {
	privBytes, err := decodeBase64Flexible(privB64)
	if err != nil || len(privBytes) != 32 {
		return "", fmt.Errorf("vapid private key must be a 32-byte raw P-256 scalar")
	}
	curve := elliptic.P256()
	d := new(big.Int).SetBytes(privBytes)
	x, y := curve.ScalarBaseMult(privBytes)
	ecdsaKey := &ecdsa.PrivateKey{
		PublicKey: ecdsa.PublicKey{Curve: curve, X: x, Y: y},
		D:         d,
	}

	headerJSON, _ := json.Marshal(map[string]string{"typ": "JWT", "alg": "ES256"})
	claimsJSON, _ := json.Marshal(map[string]any{
		"aud": audience,
		"exp": exp.UTC().Unix(),
		"sub": subject,
	})
	signingInput := base64.RawURLEncoding.EncodeToString(headerJSON) + "." + base64.RawURLEncoding.EncodeToString(claimsJSON)
	digest := sha256.Sum256([]byte(signingInput))

	r, s, err := ecdsa.Sign(rand.Reader, ecdsaKey, digest[:])
	if err != nil {
		return "", err
	}
	sig := make([]byte, 64)
	rBytes := r.Bytes()
	sBytes := s.Bytes()
	copy(sig[32-len(rBytes):32], rBytes)
	copy(sig[64-len(sBytes):64], sBytes)
	return signingInput + "." + base64.RawURLEncoding.EncodeToString(sig), nil
}

func hkdfExtract(salt, ikm []byte) []byte {
	mac := hmac.New(sha256.New, salt)
	mac.Write(ikm)
	return mac.Sum(nil)
}

func hkdfExpand(prk, info []byte, length int) []byte {
	out := make([]byte, 0, length)
	var prev []byte
	for counter := byte(1); len(out) < length; counter++ {
		mac := hmac.New(sha256.New, prk)
		mac.Write(prev)
		mac.Write(info)
		mac.Write([]byte{counter})
		prev = mac.Sum(nil)
		out = append(out, prev...)
	}
	return out[:length]
}

func decodeBase64Flexible(s string) ([]byte, error) {
	trimmed := strings.TrimSpace(s)
	for _, enc := range []*base64.Encoding{base64.RawURLEncoding, base64.URLEncoding, base64.RawStdEncoding, base64.StdEncoding} {
		if b, err := enc.DecodeString(trimmed); err == nil {
			return b, nil
		}
	}
	return nil, fmt.Errorf("invalid base64 encoding")
}
