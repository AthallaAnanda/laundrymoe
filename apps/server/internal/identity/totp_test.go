package identity

import (
	"bytes"
	"crypto/sha256"
	"strings"
	"testing"
	"time"
)

func TestTOTPGenerateVerifyAndReplayProtection(t *testing.T) {
	secret, err := GenerateTOTPSecret()
	if err != nil {
		t.Fatalf("generate secret failed: %v", err)
	}
	now := time.Date(2026, 11, 27, 9, 0, 0, 0, time.UTC)
	step := now.Unix() / totpPeriodSeconds
	code, err := ComputeTOTPCode(secret, step)
	if err != nil || len(code) != 6 {
		t.Fatalf("compute code failed: code=%q err=%v", code, err)
	}

	matched, ok := VerifyTOTPCode(secret, code, now, nil)
	if !ok || matched != step {
		t.Fatalf("expected valid TOTP code to verify at step %d", step)
	}

	// Replaying the same code at the same step MUST fail
	if _, ok := VerifyTOTPCode(secret, code, now, &matched); ok {
		t.Fatalf("replayed TOTP code must be rejected")
	}

	// Next 30s window succeeds
	nextNow := now.Add(30 * time.Second)
	nextCode, _ := ComputeTOTPCode(secret, step+1)
	if _, ok := VerifyTOTPCode(secret, nextCode, nextNow, &matched); !ok {
		t.Fatalf("expected next step TOTP code to verify")
	}
}

func TestTOTPAESGCMEncryptionAtRest(t *testing.T) {
	keyA := sha256.Sum256([]byte("test-totp-key-A"))
	keyB := sha256.Sum256([]byte("test-totp-key-B"))
	secret, err := GenerateTOTPSecret()
	if err != nil {
		t.Fatalf("generate secret: %v", err)
	}

	ct1, err := EncryptTOTPSecret(keyA[:], secret)
	if err != nil {
		t.Fatalf("encrypt 1: %v", err)
	}
	ct2, err := EncryptTOTPSecret(keyA[:], secret)
	if err != nil {
		t.Fatalf("encrypt 2: %v", err)
	}
	if !strings.HasPrefix(string(ct1), totpCipherPrefix) {
		t.Fatalf("expected v1 prefix, got %q", string(ct1))
	}
	if bytes.Equal(ct1, ct2) {
		t.Fatalf("AES-GCM must produce distinct ciphertexts via random nonces")
	}
	if bytes.Contains(ct1, []byte(secret)) {
		t.Fatalf("ciphertext must never contain plaintext secret")
	}

	plain, err := DecryptTOTPSecret(keyA[:], ct1)
	if err != nil || plain != secret {
		t.Fatalf("decrypt round-trip failed: plain=%q err=%v", plain, err)
	}
	if _, err := DecryptTOTPSecret(keyB[:], ct1); err == nil {
		t.Fatalf("decryption with wrong key must fail")
	}
	tampered := append([]byte(nil), ct1...)
	tampered[len(tampered)-2] ^= 0x01
	if _, err := DecryptTOTPSecret(keyA[:], tampered); err == nil {
		t.Fatalf("tampered ciphertext must fail authentication")
	}

	// Legacy unprefixed dev row remains readable for smooth migration
	legacy, err := DecryptTOTPSecret(keyA[:], []byte(secret))
	if err != nil || legacy != secret {
		t.Fatalf("legacy plaintext decode failed: %v", err)
	}
}

func TestRequiresTOTPForSensitiveGlobalRoles(t *testing.T) {
	owner := EffectiveAccess{GlobalPermissions: []string{"roles.create", "orders.read"}}
	if !RequiresTOTP(owner) {
		t.Fatalf("expected global roles.create holder to require TOTP")
	}
	operator := EffectiveAccess{GlobalPermissions: []string{}, BranchScopes: []BranchScopeAccess{{Permissions: []string{"orders.read"}}}}
	if RequiresTOTP(operator) {
		t.Fatalf("branch operator should not be forced into global TOTP gate")
	}
}
