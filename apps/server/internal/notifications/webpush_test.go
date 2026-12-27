package notifications

import (
	"context"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"math/big"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func generateTestVAPIDKeys(t *testing.T) (pubB64, privB64 string, ecdsaPub *ecdsa.PublicKey) {
	t.Helper()
	priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatalf("generate ecdsa key: %v", err)
	}
	privBytes := make([]byte, 32)
	dBytes := priv.D.Bytes()
	copy(privBytes[32-len(dBytes):], dBytes)

	pubBytes := make([]byte, 65)
	pubBytes[0] = 0x04
	xBytes := priv.X.Bytes()
	yBytes := priv.Y.Bytes()
	copy(pubBytes[33-len(xBytes):33], xBytes)
	copy(pubBytes[65-len(yBytes):65], yBytes)
	return base64.RawURLEncoding.EncodeToString(pubBytes), base64.RawURLEncoding.EncodeToString(privBytes), &priv.PublicKey
}

func generateTestSubscriberKeys(t *testing.T) (p256dh, auth string) {
	t.Helper()
	priv, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		t.Fatalf("generate subscriber key: %v", err)
	}
	authBytes := make([]byte, 16)
	_, _ = rand.Read(authBytes)
	return base64.RawURLEncoding.EncodeToString(priv.PublicKey().Bytes()), base64.RawURLEncoding.EncodeToString(authBytes)
}

func TestVAPIDPushSender_EncryptsAndSignsJWT(t *testing.T) {
	pubB64, privB64, ecdsaPub := generateTestVAPIDKeys(t)
	subPub, subAuth := generateTestSubscriberKeys(t)

	var gotAuth, gotEnc string
	var gotBodyLen int
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotAuth = r.Header.Get("Authorization")
		gotEnc = r.Header.Get("Content-Encoding")
		buf := make([]byte, 4096)
		n, _ := r.Body.Read(buf)
		gotBodyLen = n
		w.WriteHeader(http.StatusCreated)
	}))
	defer srv.Close()

	sender := &VAPIDPushSender{
		PublicKey:  pubB64,
		PrivateKey: privB64,
		Subject:    "mailto:ops@laundrymoe.id",
		HTTPClient: srv.Client(),
		NowFn:      func() time.Time { return time.Date(2026, 11, 27, 10, 0, 0, 0, time.UTC) },
	}
	err := sender.Send(context.Background(), PushMessage{
		Endpoint:   srv.URL + "/push/sub-1",
		P256DH:     subPub,
		AuthSecret: subAuth,
		Title:      "Tagihan siap",
		Body:       "Total cucianmu sudah final.",
		DeepLink:   "/orders/123",
	})
	if err != nil {
		t.Fatalf("Send failed: %v", err)
	}
	if gotEnc != "aes128gcm" {
		t.Fatalf("expected aes128gcm encoding, got %q", gotEnc)
	}
	if gotBodyLen <= 86 {
		t.Fatalf("expected RFC8291 header(86B) + ciphertext, got %d bytes", gotBodyLen)
	}
	if !strings.HasPrefix(gotAuth, "vapid t=") {
		t.Fatalf("unexpected Authorization header: %q", gotAuth)
	}

	// Verify JWT ES256 signature against public key
	parts := strings.Split(strings.TrimPrefix(strings.Split(gotAuth, ",")[0], "vapid t="), ".")
	if len(parts) != 3 {
		t.Fatalf("invalid jwt parts: %d", len(parts))
	}
	sigBytes, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil || len(sigBytes) != 64 {
		t.Fatalf("invalid signature bytes")
	}
	digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	r := new(big.Int).SetBytes(sigBytes[:32])
	s := new(big.Int).SetBytes(sigBytes[32:])
	if !ecdsa.Verify(ecdsaPub, digest[:], r, s) {
		t.Fatalf("VAPID ES256 JWT signature verification failed")
	}
}

func TestVAPIDPushSender_ReturnsGoneOn410(t *testing.T) {
	pubB64, privB64, _ := generateTestVAPIDKeys(t)
	subPub, subAuth := generateTestSubscriberKeys(t)

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusGone)
	}))
	defer srv.Close()

	sender := &VAPIDPushSender{
		PublicKey:  pubB64,
		PrivateKey: privB64,
		Subject:    "mailto:ops@laundrymoe.id",
		HTTPClient: srv.Client(),
	}
	err := sender.Send(context.Background(), PushMessage{
		Endpoint:   srv.URL + "/push/expired",
		P256DH:     subPub,
		AuthSecret: subAuth,
		Title:      "Test",
		Body:       "Test",
	})
	if !errors.Is(err, ErrSubscriptionGone) {
		t.Fatalf("expected ErrSubscriptionGone on 410, got %v", err)
	}
}
