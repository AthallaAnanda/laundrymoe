package media

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"sync"
	"time"
)

// ObjectStorage abstracts private R2/S3 object operations so dev and tests work without external credentials.
type ObjectStorage interface {
	PresignPut(ctx context.Context, objectKey, contentType string, sizeBytes int, ttl time.Duration) (string, map[string]string, error)
	PresignGet(ctx context.Context, objectKey string, ttl time.Duration) (string, error)
	HeadObject(ctx context.Context, objectKey string) (exists bool, sizeBytes int64, err error)
}

type localDevObject struct {
	contentType string
	sizeBytes   int64
	body        []byte
}

// LocalDevStorage is an in-memory storage adapter for local development and tests.
type LocalDevStorage struct {
	BaseURL string
	mu      sync.RWMutex
	objects map[string]localDevObject
}

func NewLocalDevStorage(baseURL string) *LocalDevStorage {
	return &LocalDevStorage{
		BaseURL: strings.TrimRight(baseURL, "/"),
		objects: map[string]localDevObject{},
	}
}

func (l *LocalDevStorage) PresignPut(_ context.Context, objectKey, contentType string, sizeBytes int, _ time.Duration) (string, map[string]string, error) {
	l.mu.Lock()
	l.objects[objectKey] = localDevObject{contentType: contentType, sizeBytes: int64(sizeBytes)}
	l.mu.Unlock()
	u := fmt.Sprintf("%s/dev-r2/%s", l.BaseURL, url.PathEscape(objectKey))
	return u, map[string]string{"Content-Type": contentType}, nil
}

func (l *LocalDevStorage) PresignGet(_ context.Context, objectKey string, _ time.Duration) (string, error) {
	return fmt.Sprintf("%s/dev-r2/%s", l.BaseURL, url.PathEscape(objectKey)), nil
}

func (l *LocalDevStorage) HeadObject(_ context.Context, objectKey string) (bool, int64, error) {
	l.mu.RLock()
	defer l.mu.RUnlock()
	obj, ok := l.objects[objectKey]
	return ok, obj.sizeBytes, nil
}

// HandleDevPut receives direct PUT uploads during local development (never mounted in production).
func (l *LocalDevStorage) HandleDevPut(w http.ResponseWriter, r *http.Request) {
	key, err := url.PathUnescape(strings.TrimPrefix(r.URL.Path, "/dev-r2/"))
	if err != nil || key == "" {
		w.WriteHeader(http.StatusBadRequest)
		return
	}
	body, err := io.ReadAll(io.LimitReader(r.Body, MaxUploadBytes+1))
	if err != nil || len(body) > MaxUploadBytes {
		w.WriteHeader(http.StatusRequestEntityTooLarge)
		return
	}
	ct := r.Header.Get("Content-Type")
	if ct == "" {
		ct = "application/octet-stream"
	}
	l.mu.Lock()
	l.objects[key] = localDevObject{contentType: ct, sizeBytes: int64(len(body)), body: body}
	l.mu.Unlock()
	w.WriteHeader(http.StatusOK)
}

// HandleDevGet serves locally uploaded dev objects (never mounted in production).
func (l *LocalDevStorage) HandleDevGet(w http.ResponseWriter, r *http.Request) {
	key, err := url.PathUnescape(strings.TrimPrefix(r.URL.Path, "/dev-r2/"))
	if err != nil || key == "" {
		w.WriteHeader(http.StatusBadRequest)
		return
	}
	l.mu.RLock()
	obj, ok := l.objects[key]
	l.mu.RUnlock()
	if !ok {
		w.WriteHeader(http.StatusNotFound)
		return
	}
	if obj.contentType != "" {
		w.Header().Set("Content-Type", obj.contentType)
	}
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(obj.body)
}

// S3Presigner generates AWS SigV4 presigned URLs for Cloudflare R2 (region "auto") using Go stdlib only.
type S3Presigner struct {
	Endpoint  string // e.g. https://<accountid>.r2.cloudflarestorage.com
	Bucket    string
	Region    string // "auto" for Cloudflare R2
	AccessKey string
	SecretKey string
	Client    *http.Client
	NowFn     func() time.Time
}

func (s *S3Presigner) now() time.Time {
	if s.NowFn != nil {
		return s.NowFn().UTC()
	}
	return time.Now().UTC()
}

func (s *S3Presigner) region() string {
	if s.Region == "" {
		return "auto"
	}
	return s.Region
}

func (s *S3Presigner) PresignPut(_ context.Context, objectKey, contentType string, _ int, ttl time.Duration) (string, map[string]string, error) {
	signed, err := s.presign(http.MethodPut, objectKey, ttl)
	if err != nil {
		return "", nil, err
	}
	return signed, map[string]string{"Content-Type": contentType}, nil
}

func (s *S3Presigner) PresignGet(_ context.Context, objectKey string, ttl time.Duration) (string, error) {
	return s.presign(http.MethodGet, objectKey, ttl)
}

func (s *S3Presigner) HeadObject(ctx context.Context, objectKey string) (bool, int64, error) {
	signed, err := s.presign(http.MethodHead, objectKey, time.Minute)
	if err != nil {
		return false, 0, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodHead, signed, nil)
	if err != nil {
		return false, 0, err
	}
	client := s.Client
	if client == nil {
		client = &http.Client{Timeout: 8 * time.Second}
	}
	resp, err := client.Do(req)
	if err != nil {
		return false, 0, err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		return false, 0, nil
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return false, 0, fmt.Errorf("r2 head object returned status %d", resp.StatusCode)
	}
	return true, resp.ContentLength, nil
}

func (s *S3Presigner) presign(method, objectKey string, ttl time.Duration) (string, error) {
	if s.Endpoint == "" || s.Bucket == "" || s.AccessKey == "" || s.SecretKey == "" {
		return "", fmt.Errorf("r2 storage credentials not configured")
	}
	u, err := url.Parse(strings.TrimRight(s.Endpoint, "/") + "/" + s.Bucket + "/" + strings.TrimLeft(objectKey, "/"))
	if err != nil {
		return "", err
	}
	now := s.now()
	amzDate := now.Format("20060102T150405Z")
	dateStamp := now.Format("20060102")
	region := s.region()
	credentialScope := fmt.Sprintf("%s/%s/s3/aws4_request", dateStamp, region)

	query := url.Values{}
	query.Set("X-Amz-Algorithm", "AWS4-HMAC-SHA256")
	query.Set("X-Amz-Credential", s.AccessKey+"/"+credentialScope)
	query.Set("X-Amz-Date", amzDate)
	query.Set("X-Amz-Expires", fmt.Sprintf("%d", int(ttl.Seconds())))
	query.Set("X-Amz-SignedHeaders", "host")

	canonicalQuery := encodeCanonicalQuery(query)
	canonicalHeaders := fmt.Sprintf("host:%s\n", u.Host)
	canonicalRequest := strings.Join([]string{
		method,
		u.EscapedPath(),
		canonicalQuery,
		canonicalHeaders,
		"host",
		"UNSIGNED-PAYLOAD",
	}, "\n")

	hash := sha256.Sum256([]byte(canonicalRequest))
	stringToSign := strings.Join([]string{
		"AWS4-HMAC-SHA256",
		amzDate,
		credentialScope,
		hex.EncodeToString(hash[:]),
	}, "\n")

	signingKey := deriveSigningKey(s.SecretKey, dateStamp, region, "s3")
	sig := hmacSHA256(signingKey, stringToSign)

	u.RawQuery = canonicalQuery + "&X-Amz-Signature=" + hex.EncodeToString(sig)
	return u.String(), nil
}

func encodeCanonicalQuery(v url.Values) string {
	keys := make([]string, 0, len(v))
	for k := range v {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	parts := make([]string, 0, len(keys))
	for _, k := range keys {
		vals := v[k]
		sort.Strings(vals)
		for _, val := range vals {
			parts = append(parts, awsURIEncode(k)+"="+awsURIEncode(val))
		}
	}
	return strings.Join(parts, "&")
}

func awsURIEncode(s string) string {
	return strings.ReplaceAll(url.QueryEscape(s), "+", "%20")
}

func hmacSHA256(key []byte, data string) []byte {
	m := hmac.New(sha256.New, key)
	m.Write([]byte(data))
	return m.Sum(nil)
}

func deriveSigningKey(secret, dateStamp, region, service string) []byte {
	kDate := hmacSHA256([]byte("AWS4"+secret), dateStamp)
	kRegion := hmacSHA256(kDate, region)
	kService := hmacSHA256(kRegion, service)
	return hmacSHA256(kService, "aws4_request")
}
