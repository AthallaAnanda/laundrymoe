package clock

import "time"

// Clock abstracts time.Now so deadlines (24h delivery payment, 5m OTP, 2h cancel) are deterministically testable.
type Clock interface {
	Now() time.Time
}

type SystemClock struct{}

func (SystemClock) Now() time.Time { return time.Now().UTC() }

type FixedClock struct {
	Current time.Time
}

func (f *FixedClock) Now() time.Time { return f.Current.UTC() }

func (f *FixedClock) Advance(d time.Duration) { f.Current = f.Current.Add(d) }
