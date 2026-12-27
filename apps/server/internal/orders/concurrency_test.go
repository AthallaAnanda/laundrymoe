package orders

import (
	"context"
	"errors"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
)

// TestSlotReservationConcurrencyPostgres proves T01 against a real PostgreSQL instance
// using SELECT ... FOR UPDATE row locking across 16 simultaneous goroutines competing for 1 stop.
// Set LMOE_INTEGRATION_DB_URL to run in CI or against deploy/docker-compose.dev.yml.
func TestSlotReservationConcurrencyPostgres(t *testing.T) {
	dsn := os.Getenv("LMOE_INTEGRATION_DB_URL")
	if dsn == "" {
		t.Skip("set LMOE_INTEGRATION_DB_URL to run PostgreSQL slot-race integration test")
	}
	ctx := context.Background()
	pool, err := db.Open(ctx, dsn)
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer pool.Close()

	var branchID uuid.UUID
	if err := pool.QueryRow(ctx, `SELECT id FROM branches WHERE status = 'active' LIMIT 1`).Scan(&branchID); err != nil {
		t.Fatalf("seed at least one active branch first: %v", err)
	}

	slotID := uuid.Must(uuid.NewV7())
	starts := time.Now().UTC().Add(24 * time.Hour).Truncate(time.Second)
	ends := starts.Add(2 * time.Hour)
	cutoff := starts.Add(-90 * time.Minute)

	_, err = pool.Exec(ctx, `
		INSERT INTO slots (id, branch_id, slot_type, service_date, starts_at, ends_at, cutoff_at, label, max_stops, max_units)
		VALUES ($1, $2, 'pickup', $3::date, $4, $5, $6, 'Race Test Slot', 1, 12)
	`, slotID, branchID, starts.Format("2006-01-02"), starts, ends, cutoff)
	if err != nil {
		t.Fatalf("insert test slot: %v", err)
	}
	defer func() {
		_, _ = pool.Exec(ctx, `DELETE FROM slots WHERE id = $1`, slotID)
	}()

	const workers = 16
	var succeeded atomic.Int32
	var conflicts atomic.Int32
	var unexpected atomic.Int32

	var wg sync.WaitGroup
	startGate := make(chan struct{})
	for range workers {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-startGate
			err := db.WithTx(ctx, pool, func(tx pgx.Tx) error {
				var maxStops, resStops int
				if err := tx.QueryRow(ctx, `SELECT max_stops, reserved_stops FROM slots WHERE id = $1 FOR UPDATE`, slotID).Scan(&maxStops, &resStops); err != nil {
					return err
				}
				if resStops+1 > maxStops {
					return errSlotFull
				}
				_, err := tx.Exec(ctx, `UPDATE slots SET reserved_stops = reserved_stops + 1, reserved_units = reserved_units + 1 WHERE id = $1`, slotID)
				return err
			})
			switch {
			case err == nil:
				succeeded.Add(1)
			case errors.Is(err, errSlotFull):
				conflicts.Add(1)
			default:
				unexpected.Add(1)
			}
		}()
	}

	close(startGate)
	wg.Wait()

	if unexpected.Load() != 0 {
		t.Fatalf("unexpected db errors: %d", unexpected.Load())
	}
	if succeeded.Load() != 1 || conflicts.Load() != workers-1 {
		t.Fatalf("T01 oversell failure: succeeded=%d conflicts=%d (expected 1 / %d)", succeeded.Load(), conflicts.Load(), workers-1)
	}
}

var errSlotFull = errors.New("slot_capacity_exceeded")
