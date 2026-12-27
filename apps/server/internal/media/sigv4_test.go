package media

import (
	"context"
	"strings"
	"testing"
	"time"
)

func TestS3PresignerProducesSignedURL(t *testing.T) {
	p := &S3Presigner{
		Endpoint:  "https://demoaccount.r2.cloudflarestorage.com",
		Bucket:    "laundrymoe-media",
		Region:    "auto",
		AccessKey: "AKIAEXAMPLE",
		SecretKey: "SECRETEXAMPLE",
		NowFn:     func() time.Time { return time.Date(2026, 11, 27, 6, 0, 0, 0, time.UTC) },
	}
	putURL, headers, err := p.PresignPut(context.Background(), "private/2026/11/test.jpg", "image/jpeg", 1024, 15*time.Minute)
	if err != nil {
		t.Fatalf("presign put failed: %v", err)
	}
	if !strings.Contains(putURL, "X-Amz-Algorithm=AWS4-HMAC-SHA256") || !strings.Contains(putURL, "X-Amz-Signature=") {
		t.Fatalf("missing SigV4 parameters in URL: %s", putURL)
	}
	if headers["Content-Type"] != "image/jpeg" {
		t.Fatalf("expected Content-Type header, got %v", headers)
	}

	getURL, err := p.PresignGet(context.Background(), "private/2026/11/test.jpg", 5*time.Minute)
	if err != nil || !strings.Contains(getURL, "X-Amz-Expires=300") {
		t.Fatalf("expected 300s expiry in GET URL: %s (err=%v)", getURL, err)
	}
}
