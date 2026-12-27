package identity

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1"
	"crypto/subtle"
	"encoding/base32"
	"encoding/base64"
	"encoding/binary"
	"fmt"
	"io"
	"net/url"
	"strings"
	"time"
)

const (
	totpPeriodSeconds = 30
	totpDigits        = 6
	totpCipherPrefix  = "v1:"
)

// GenerateTOTPSecret creates a 160-bit base32 secret compatible with Google Authenticator / 1Password / Bitwarden.
func GenerateTOTPSecret() (string, error) {
	raw := make([]byte, 20)
	if _, err := rand.Read(raw); err != nil {
		return "", fmt.Errorf("generate totp secret: %w", err)
	}
	return base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(raw), nil
}

// EncryptTOTPSecret seals a base32 TOTP secret using AES-256-GCM with a fresh random 96-bit nonce.
func EncryptTOTPSecret(key []byte, base32Secret string) ([]byte, error) {
	if len(key) != 32 {
		return nil, fmt.Errorf("totp encryption key must be 32 bytes")
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("init aes cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, fmt.Errorf("init aes-gcm: %w", err)
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, fmt.Errorf("generate totp nonce: %w", err)
	}
	sealed := gcm.Seal(nonce, nonce, []byte(strings.TrimSpace(base32Secret)), nil)
	return []byte(totpCipherPrefix + base64.StdEncoding.EncodeToString(sealed)), nil
}

// DecryptTOTPSecret decrypts a v1 AES-256-GCM sealed secret.
// If stored does not carry the v1 prefix (legacy dev row), it returns the raw secret string directly.
func DecryptTOTPSecret(key []byte, stored []byte) (string, error) {
	if !bytes.HasPrefix(stored, []byte(totpCipherPrefix)) {
		return strings.TrimSpace(string(stored)), nil
	}
	if len(key) != 32 {
		return "", fmt.Errorf("totp encryption key must be 32 bytes")
	}
	raw, err := base64.StdEncoding.DecodeString(string(bytes.TrimPrefix(stored, []byte(totpCipherPrefix))))
	if err != nil {
		return "", fmt.Errorf("decode totp ciphertext: %w", err)
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", fmt.Errorf("init aes cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", fmt.Errorf("init aes-gcm: %w", err)
	}
	ns := gcm.NonceSize()
	if len(raw) <= ns {
		return "", fmt.Errorf("totp ciphertext truncated")
	}
	plain, err := gcm.Open(nil, raw[:ns], raw[ns:], nil)
	if err != nil {
		return "", fmt.Errorf("decrypt totp secret: %w", err)
	}
	return string(plain), nil
}

// BuildTOTPURI constructs an otpauth:// provisioning URI for QR enrollment.
func BuildTOTPURI(issuer, accountEmail, base32Secret string) string {
	label := url.PathEscape(issuer + ":" + accountEmail)
	v := url.Values{}
	v.Set("secret", base32Secret)
	v.Set("issuer", issuer)
	v.Set("algorithm", "SHA1")
	v.Set("digits", "6")
	v.Set("period", "30")
	return "otpauth://totp/" + label + "?" + v.Encode()
}

// ComputeTOTPCode calculates the RFC 6238 6-digit TOTP code for a given time step.
func ComputeTOTPCode(base32Secret string, step int64) (string, error) {
	norm := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(base32Secret), " ", ""))
	key, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(norm)
	if err != nil {
		return "", fmt.Errorf("decode totp secret: %w", err)
	}
	var msg [8]byte
	binary.BigEndian.PutUint64(msg[:], uint64(step))

	mac := hmac.New(sha1.New, key)
	mac.Write(msg[:])
	sum := mac.Sum(nil)

	offset := sum[len(sum)-1] & 0x0f
	codeInt := (int(sum[offset]&0x7f) << 24) |
		(int(sum[offset+1]&0xff) << 16) |
		(int(sum[offset+2]&0xff) << 8) |
		int(sum[offset+3]&0xff)
	codeInt %= 1_000_000
	return fmt.Sprintf("%06d", codeInt), nil
}

// VerifyTOTPCode validates a 6-digit code within ±1 time step (±30s) and rejects replayed steps <= lastUsedStep.
func VerifyTOTPCode(base32Secret, code string, now time.Time, lastUsedStep *int64) (matchedStep int64, ok bool) {
	clean := strings.TrimSpace(code)
	if len(clean) != totpDigits {
		return 0, false
	}
	currentStep := now.UTC().Unix() / totpPeriodSeconds
	for _, delta := range []int64{-1, 0, 1} {
		step := currentStep + delta
		if lastUsedStep != nil && step <= *lastUsedStep {
			continue
		}
		expected, err := ComputeTOTPCode(base32Secret, step)
		if err != nil {
			return 0, false
		}
		if subtle.ConstantTimeCompare([]byte(clean), []byte(expected)) == 1 {
			return step, true
		}
	}
	return 0, false
}

// RequiresTOTP returns true when a staff user holds sensitive global permissions (ADR-0002).
func RequiresTOTP(access EffectiveAccess) bool {
	sensitive := map[string]bool{
		"roles.create":    true,
		"roles.update":    true,
		"roles.archive":   true,
		"access.assign":   true,
		"refunds.approve": true,
		"policies.update": true,
	}
	for _, p := range access.GlobalPermissions {
		if sensitive[p] {
			return true
		}
	}
	return false
}
