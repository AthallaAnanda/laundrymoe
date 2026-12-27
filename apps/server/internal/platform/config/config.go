package config

import (
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config holds typed runtime settings loaded strictly from environment variables.
// Secrets never have production defaults and never appear in frontend VITE_ variables.
type Config struct {
	Env                string
	ListenAddr         string
	DatabaseURL        string
	CustomerHost       string
	StaffHost          string
	WebhookHost        string
	CookieSecure       bool
	OTPPepper          string
	OTPProvider        string // "log" | "whatsapp" | "email"
	TOTPEncryptionKey  []byte // 32-byte AES-256-GCM key for staff_totp_secrets.secret_ciphertext
	WhatsAppToken      string
	WhatsAppPhoneID    string
	SMTPHost           string
	SMTPPort           int
	SMTPUser           string
	SMTPPassword       string
	SMTPFrom           string
	DOKUClientID       string
	DOKUSecretKey      string
	DOKUBaseURL        string
	R2Endpoint         string
	R2Bucket           string
	R2AccessKeyID      string
	R2SecretAccessKey  string
	VAPIDPublicKey     string
	VAPIDPrivateKey    string
	VAPIDSubject       string
	ShutdownTimeout    time.Duration
	CustomerSessionTTL time.Duration
	StaffSessionTTL    time.Duration
}

func Load() (Config, error) {
	env := getenv("LMOE_ENV", "development")
	cookieSecure := env == "production" || env == "staging"
	if raw := os.Getenv("LMOE_COOKIE_SECURE"); raw != "" {
		parsed, err := strconv.ParseBool(raw)
		if err != nil {
			return Config{}, fmt.Errorf("invalid LMOE_COOKIE_SECURE: %w", err)
		}
		cookieSecure = parsed
	}

	smtpPort := 587
	if raw := os.Getenv("LMOE_SMTP_PORT"); raw != "" {
		p, err := strconv.Atoi(raw)
		if err != nil || p <= 0 {
			return Config{}, fmt.Errorf("invalid LMOE_SMTP_PORT: %q", raw)
		}
		smtpPort = p
	}

	totpKey, err := parseEncryptionKey(os.Getenv("LMOE_TOTP_ENCRYPTION_KEY"), env)
	if err != nil {
		return Config{}, err
	}

	cfg := Config{
		Env:                env,
		ListenAddr:         getenv("LMOE_LISTEN_ADDR", ":8080"),
		DatabaseURL:        os.Getenv("DATABASE_URL"),
		CustomerHost:       strings.ToLower(getenv("LMOE_CUSTOMER_HOST", "app.laundrymoe.id")),
		StaffHost:          strings.ToLower(getenv("LMOE_STAFF_HOST", "staff.laundrymoe.id")),
		WebhookHost:        strings.ToLower(getenv("LMOE_WEBHOOK_HOST", "pay-hook.laundrymoe.id")),
		CookieSecure:       cookieSecure,
		OTPPepper:          getenv("LMOE_OTP_PEPPER", "dev-only-change-in-production"),
		OTPProvider:        strings.ToLower(getenv("LMOE_OTP_PROVIDER", "log")),
		TOTPEncryptionKey:  totpKey,
		WhatsAppToken:      os.Getenv("LMOE_WHATSAPP_TOKEN"),
		WhatsAppPhoneID:    os.Getenv("LMOE_WHATSAPP_PHONE_ID"),
		SMTPHost:           os.Getenv("LMOE_SMTP_HOST"),
		SMTPPort:           smtpPort,
		SMTPUser:           os.Getenv("LMOE_SMTP_USER"),
		SMTPPassword:       os.Getenv("LMOE_SMTP_PASSWORD"),
		SMTPFrom:           getenv("LMOE_SMTP_FROM", "no-reply@laundrymoe.id"),
		DOKUClientID:       os.Getenv("DOKU_CLIENT_ID"),
		DOKUSecretKey:      os.Getenv("DOKU_SECRET_KEY"),
		DOKUBaseURL:        getenv("DOKU_BASE_URL", "https://api-sandbox.doku.com"),
		R2Endpoint:         os.Getenv("R2_ENDPOINT"),
		R2Bucket:           getenv("R2_BUCKET", "laundrymoe-media"),
		R2AccessKeyID:      os.Getenv("R2_ACCESS_KEY_ID"),
		R2SecretAccessKey:  os.Getenv("R2_SECRET_ACCESS_KEY"),
		VAPIDPublicKey:     strings.TrimSpace(os.Getenv("LMOE_VAPID_PUBLIC_KEY")),
		VAPIDPrivateKey:    strings.TrimSpace(os.Getenv("LMOE_VAPID_PRIVATE_KEY")),
		VAPIDSubject:       getenv("LMOE_VAPID_SUBJECT", "mailto:ops@laundrymoe.id"),
		ShutdownTimeout:    15 * time.Second,
		CustomerSessionTTL: 30 * 24 * time.Hour,
		StaffSessionTTL:    7 * 24 * time.Hour,
	}

	if cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	}
	if cfg.Env == "production" && cfg.OTPPepper == "dev-only-change-in-production" {
		return Config{}, fmt.Errorf("LMOE_OTP_PEPPER must be set in production")
	}
	return cfg, nil
}

// parseEncryptionKey parses a 32-byte AES-256 key from 64-char hex or base64 (standard/raw).
func parseEncryptionKey(raw, env string) ([]byte, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		if env == "production" {
			return nil, fmt.Errorf("LMOE_TOTP_ENCRYPTION_KEY must be set (32-byte hex or base64) in production")
		}
		sum := sha256.Sum256([]byte("lmoe-dev-totp-encryption-key-change-in-production"))
		return sum[:], nil
	}
	if b, err := hex.DecodeString(trimmed); err == nil && len(b) == 32 {
		return b, nil
	}
	for _, enc := range []*base64.Encoding{base64.StdEncoding, base64.RawStdEncoding, base64.URLEncoding, base64.RawURLEncoding} {
		if b, err := enc.DecodeString(trimmed); err == nil && len(b) == 32 {
			return b, nil
		}
	}
	return nil, fmt.Errorf("LMOE_TOTP_ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex chars or base64)")
}

func getenv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
