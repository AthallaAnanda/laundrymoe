package identity

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"net/smtp"
	"time"

	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/config"
)

// OTPSender delivers 6-digit login OTPs behind an interface so development/staging can run
// before Meta Business verification completes.
type OTPSender interface {
	SendOTP(ctx context.Context, channel, destination, code string) error
}

type LogOTPSender struct {
	Logger *slog.Logger
}

func (s *LogOTPSender) SendOTP(ctx context.Context, channel, destination, code string) error {
	// Never used in production; dev/staging only.
	s.Logger.InfoContext(ctx, "DEV OTP dispatched", "channel", channel, "destination_masked", maskDestination(destination), "code", code)
	return nil
}

type WhatsAppOTPSender struct {
	Token      string
	PhoneID    string
	HTTPClient *http.Client
	Fallback   OTPSender
}

func (s *WhatsAppOTPSender) SendOTP(ctx context.Context, channel, destination, code string) error {
	if channel == "email" && s.Fallback != nil {
		return s.Fallback.SendOTP(ctx, channel, destination, code)
	}
	if s.Token == "" || s.PhoneID == "" {
		return fmt.Errorf("whatsapp cloud api credentials not configured")
	}
	payload := map[string]any{
		"messaging_product": "whatsapp",
		"to":                destination,
		"type":              "template",
		"template": map[string]any{
			"name":     "laundrymoe_otp_id",
			"language": map[string]string{"code": "id"},
			"components": []map[string]any{
				{
					"type": "body",
					"parameters": []map[string]string{
						{"type": "text", "text": code},
					},
				},
			},
		},
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	url := fmt.Sprintf("https://graph.facebook.com/v21.0/%s/messages", s.PhoneID)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+s.Token)
	req.Header.Set("Content-Type", "application/json")

	client := s.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 8 * time.Second}
	}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("whatsapp cloud api request: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("whatsapp cloud api returned status %d", resp.StatusCode)
	}
	return nil
}

type EmailOTPSender struct {
	Host     string
	Port     int
	User     string
	Password string
	From     string
}

func (s *EmailOTPSender) SendOTP(_ context.Context, _, destination, code string) error {
	if s.Host == "" {
		return fmt.Errorf("smtp host not configured")
	}
	addr := fmt.Sprintf("%s:%d", s.Host, s.Port)
	msg := fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: Kode Verifikasi LaundryMoe\r\n\r\nKode masuk LaundryMoe Anda adalah %s. Berlaku 5 menit. Jangan bagikan kode ini kepada siapa pun.\r\n", s.From, destination, code)
	var auth smtp.Auth
	if s.User != "" {
		auth = smtp.PlainAuth("", s.User, s.Password, s.Host)
	}
	return smtp.SendMail(addr, auth, s.From, []string{destination}, []byte(msg))
}

func NewOTPSender(cfg config.Config, logger *slog.Logger) OTPSender {
	emailSender := &EmailOTPSender{
		Host:     cfg.SMTPHost,
		Port:     cfg.SMTPPort,
		User:     cfg.SMTPUser,
		Password: cfg.SMTPPassword,
		From:     cfg.SMTPFrom,
	}
	switch cfg.OTPProvider {
	case "whatsapp":
		return &WhatsAppOTPSender{
			Token:    cfg.WhatsAppToken,
			PhoneID:  cfg.WhatsAppPhoneID,
			Fallback: emailSender,
		}
	case "email":
		return emailSender
	default:
		return &LogOTPSender{Logger: logger}
	}
}

func maskDestination(dest string) string {
	if len(dest) <= 4 {
		return "****"
	}
	return dest[:2] + "***" + dest[len(dest)-2:]
}
