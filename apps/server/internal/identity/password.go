package identity

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"math/big"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	argonTime    = 3
	argonMemory  = 64 * 1024
	argonThreads = 2
	argonKeyLen  = 32
	argonSaltLen = 16
)

// HashPassword hashes a plaintext password with argon2id using PHC string format.
func HashPassword(password string) (string, error) {
	salt := make([]byte, argonSaltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("generate salt: %w", err)
	}
	hash := argon2.IDKey([]byte(password), salt, argonTime, argonMemory, argonThreads, argonKeyLen)
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version,
		argonMemory,
		argonTime,
		argonThreads,
		base64.RawStdEncoding.EncodeToString(salt),
		base64.RawStdEncoding.EncodeToString(hash),
	), nil
}

// VerifyPassword performs a constant-time argon2id verification against a PHC-formatted hash.
func VerifyPassword(password, encoded string) bool {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[1] != "argon2id" {
		return false
	}
	var version int
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil || version != argon2.Version {
		return false
	}
	var memory, timeCost uint32
	var threads uint8
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &memory, &timeCost, &threads); err != nil {
		return false
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return false
	}
	expectedHash, err := base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil {
		return false
	}
	computed := argon2.IDKey([]byte(password), salt, timeCost, memory, threads, uint32(len(expectedHash)))
	return subtle.ConstantTimeCompare(computed, expectedHash) == 1
}

// GenerateOpaqueToken generates a cryptographically secure 256-bit base64url token and its SHA-256 digest.
func GenerateOpaqueToken() (plain string, digest []byte, err error) {
	raw := make([]byte, 32)
	if _, err = rand.Read(raw); err != nil {
		return "", nil, fmt.Errorf("generate token: %w", err)
	}
	plain = base64.RawURLEncoding.EncodeToString(raw)
	sum := sha256.Sum256([]byte(plain))
	return plain, sum[:], nil
}

func HashToken(plain string) []byte {
	sum := sha256.Sum256([]byte(plain))
	return sum[:]
}

// GenerateOTPCode returns a uniformly random 6-digit numeric OTP.
func GenerateOTPCode() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1_000_000))
	if err != nil {
		return "", fmt.Errorf("generate otp: %w", err)
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

func HashOTP(pepper, challengeID, code string) []byte {
	mac := hmac.New(sha256.New, []byte(pepper))
	mac.Write([]byte(challengeID))
	mac.Write([]byte(":"))
	mac.Write([]byte(code))
	return mac.Sum(nil)
}

func VerifyOTP(pepper, challengeID, code string, expected []byte) bool {
	computed := HashOTP(pepper, challengeID, code)
	return subtle.ConstantTimeCompare(computed, expected) == 1
}

// NormalizeIndonesianPhone normalizes common local phone formats (08xx, 628xx, +628xx) into E.164.
func NormalizeIndonesianPhone(raw string) (string, error) {
	var digits strings.Builder
	trimmed := strings.TrimSpace(raw)
	for i, r := range trimmed {
		if r == '+' && i == 0 {
			continue
		}
		if r >= '0' && r <= '9' {
			digits.WriteRune(r)
		} else if r == ' ' || r == '-' || r == '(' || r == ')' {
			continue
		} else {
			return "", fmt.Errorf("nomor telepon mengandung karakter tidak valid")
		}
	}
	s := digits.String()
	switch {
	case strings.HasPrefix(s, "0"):
		s = "62" + s[1:]
	case strings.HasPrefix(s, "8"):
		s = "62" + s
	}
	if len(s) < 9 || len(s) > 15 || !strings.HasPrefix(s, "62") {
		return "", fmt.Errorf("format nomor telepon Indonesia tidak valid")
	}
	return "+" + s, nil
}
