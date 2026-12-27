package httpapi

import (
	"fmt"
	"net"
	"net/http"
	"sync"
	"time"
)

// RateLimiter implements an in-memory fixed-window limiter per key (IP or user) for single-VPS deployments.
// Protects OTP, staff login, coverage checks, and checkout endpoints against brute force and abuse.
type RateLimiter struct {
	Limit  int
	Window time.Duration
	NowFn  func() time.Time

	mu      sync.Mutex
	buckets map[string]*rateBucket
}

type rateBucket struct {
	count   int
	resetAt time.Time
}

func NewRateLimiter(limit int, window time.Duration, nowFn func() time.Time) *RateLimiter {
	if nowFn == nil {
		nowFn = func() time.Time { return time.Now().UTC() }
	}
	return &RateLimiter{
		Limit:   limit,
		Window:  window,
		NowFn:   nowFn,
		buckets: map[string]*rateBucket{},
	}
}

func (rl *RateLimiter) Allow(key string) (allowed bool, retryAfterSec int) {
	now := rl.NowFn()
	rl.mu.Lock()
	defer rl.mu.Unlock()

	// Lazy prune if map grows large
	if len(rl.buckets) > 10000 {
		for k, b := range rl.buckets {
			if !now.Before(b.resetAt) {
				delete(rl.buckets, k)
			}
		}
	}

	b, ok := rl.buckets[key]
	if !ok || !now.Before(b.resetAt) {
		rl.buckets[key] = &rateBucket{count: 1, resetAt: now.Add(rl.Window)}
		return true, 0
	}
	if b.count >= rl.Limit {
		secs := int(b.resetAt.Sub(now).Seconds())
		if secs < 1 {
			secs = 1
		}
		return false, secs
	}
	b.count++
	return true, 0
}

func (rl *RateLimiter) Middleware(keyFn func(r *http.Request) string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			key := ""
			if keyFn != nil {
				key = keyFn(r)
			}
			if key == "" {
				key = ClientIPFromRequest(r)
			}
			allowed, retryAfter := rl.Allow(key)
			if !allowed {
				w.Header().Set("Retry-After", fmt.Sprintf("%d", retryAfter))
				WriteError(w, r, nil, TooManyRequests("RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi beberapa saat."))
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func ClientIPFromRequest(r *http.Request) string {
	if host, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
		return host
	}
	return r.RemoteAddr
}
