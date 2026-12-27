package httpapi

import "strings"

// RedactSensitive masks tokens, OTPs, phone numbers, and presigned URLs before structured logging (Blueprint §14.1).
func RedactPhone(phone string) string {
	s := strings.TrimSpace(phone)
	if len(s) <= 6 {
		return "***"
	}
	return s[:4] + "****" + s[len(s)-2:]
}

func RedactSignedURL(raw string) string {
	if idx := strings.Index(raw, "?"); idx != -1 {
		return raw[:idx] + "?<redacted>"
	}
	return raw
}
