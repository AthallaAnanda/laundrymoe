package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/billing"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/branch"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/catalog"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/claims"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/customer"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/handover"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/media"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/notifications"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/operations"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/orders"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/config"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/reporting"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/routing"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/server"
	sqlfiles "github.com/laundrymoe/pwa-laundrymoe/apps/server/sql"
	"github.com/pressly/goose/v3"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	if len(os.Args) < 2 {
		logger.Error("usage: lmoe <serve|worker|migrate|seed>")
		os.Exit(2)
	}

	cfg, err := config.Load()
	if err != nil {
		logger.Error("load config failed", "err", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	switch os.Args[1] {
	case "migrate":
		if err := runMigrate(ctx, cfg.DatabaseURL); err != nil {
			logger.Error("migrate failed", "err", err)
			os.Exit(1)
		}
		logger.Info("migrations applied successfully")
	case "seed":
		if err := runSeed(ctx, cfg, logger); err != nil {
			logger.Error("seed failed", "err", err)
			os.Exit(1)
		}
	case "serve":
		if err := runServe(ctx, cfg, logger); err != nil {
			logger.Error("server exited with error", "err", err)
			os.Exit(1)
		}
	case "worker":
		if err := runWorker(ctx, cfg, logger); err != nil {
			logger.Error("worker exited with error", "err", err)
			os.Exit(1)
		}
	default:
		logger.Error("unknown subcommand", "cmd", os.Args[1])
		os.Exit(2)
	}
}

func runMigrate(ctx context.Context, databaseURL string) error {
	pool, err := db.Open(ctx, databaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	sqlDB := stdlib.OpenDBFromPool(pool)
	defer sqlDB.Close()

	goose.SetBaseFS(sqlfiles.Migrations)
	if err := goose.SetDialect("postgres"); err != nil {
		return err
	}
	return goose.UpContext(ctx, sqlDB, "migrations")
}

func runSeed(ctx context.Context, cfg config.Config, logger *slog.Logger) error {
	pool, err := db.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	initialBranches := []struct {
		code, name, addr string
		lat, lng         float64
		radiusM          int
	}{
		{"SBY-PUSAT", "LaundryMoe Surabaya Pusat", "Tegalsari, Surabaya", -7.2654, 112.7425, 5000},
		{"SBY-TIMUR", "LaundryMoe Surabaya Timur", "Mulyorejo, Surabaya", -7.2662, 112.7891, 5000},
		{"SBY-BARAT", "LaundryMoe Surabaya Barat", "Wiyung, Surabaya", -7.3105, 112.6947, 5500},
		{"SBY-SELATAN", "LaundryMoe Surabaya Selatan", "Wonocolo, Surabaya", -7.3268, 112.7393, 5000},
	}

	var branchIDs []uuid.UUID
	for _, b := range initialBranches {
		id := uuid.Must(uuid.NewV7())
		cvID := uuid.Must(uuid.NewV7())
		var branchID uuid.UUID
		err := pool.QueryRow(ctx, `
			INSERT INTO branches (id, code, name, address_text, lat, lng, location, coverage_type, radius_m, priority, status)
			VALUES ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_MakePoint($6, $5), 4326)::geography, 'radius', $7, 100, 'active')
			ON CONFLICT (code) DO UPDATE SET code = EXCLUDED.code
			RETURNING id
		`, id, b.code, b.name, b.addr, b.lat, b.lng, b.radiusM).Scan(&branchID)
		if err == nil {
			branchIDs = append(branchIDs, branchID)
			_, _ = pool.Exec(ctx, `
				INSERT INTO branch_coverage_versions (id, branch_id, version_no, coverage_type, radius_m, priority, reason)
				VALUES ($1, $2, 1, 'radius', $3, 100, 'Initial seed coverage')
				ON CONFLICT (branch_id, version_no) DO NOTHING
			`, cvID, branchID, b.radiusM)
			_, _ = pool.Exec(ctx, `
				INSERT INTO vehicles (id, branch_id, code, name, plate_number, max_stops, max_units, active)
				VALUES ($1, $2, 'MTR-01', 'Motor Kurir 01', 'L 1001 LM', 8, 12, true)
				ON CONFLICT (branch_id, code) DO NOTHING
			`, uuid.Must(uuid.NewV7()), branchID)
		}
	}

	initialServices := []struct {
		code, name, tagline, cat, unit string
		price                          int64
		loadUnits, durHours            int
		minQty                         *float64
		popular                        bool
	}{
		{"cks", "Cuci Kering Setrika", "Rapi, wangi, siap pakai", "kiloan", "kg", 10000, 1, 48, ptrFloat(3), true},
		{"ckl", "Cuci Kering Lipat", "Hemat untuk harian", "kiloan", "kg", 8000, 1, 48, ptrFloat(3), false},
		{"str", "Setrika Saja", "Sudah dicuci, tinggal rapi", "kiloan", "kg", 6000, 1, 24, ptrFloat(3), false},
		{"bed", "Bed Cover", "Single hingga king size", "satuan", "item", 35000, 2, 72, nil, false},
		{"jeans", "Denim & Jaket", "Perawatan untuk denim favoritmu", "satuan", "item", 18000, 1, 72, nil, false},
		{"shoe", "Deep Clean Sepatu", "Sol, bagian atas, dan tali", "khusus", "pasang", 45000, 1, 96, nil, true},
	}

	for idx, svc := range initialServices {
		var svcID uuid.UUID
		err := pool.QueryRow(ctx, `
			INSERT INTO services (id, code, name, tagline, category, unit, bag_load_units, estimated_duration_hours, min_qty, popular, sort_order, active)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)
			ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
			RETURNING id
		`, uuid.Must(uuid.NewV7()), svc.code, svc.name, svc.tagline, svc.cat, svc.unit, svc.loadUnits, svc.durHours, svc.minQty, svc.popular, (idx+1)*10).Scan(&svcID)
		if err != nil {
			continue
		}
		for _, bid := range branchIDs {
			_, _ = pool.Exec(ctx, `
				INSERT INTO branch_rates (id, branch_id, service_id, price_idr, min_qty, pickup_fee_idr, effective_from, active)
				SELECT $1, $2, $3, $4, $5, 5000, date_trunc('day', now()), true
				WHERE NOT EXISTS (
					SELECT 1 FROM branch_rates WHERE branch_id = $2 AND service_id = $3 AND active = true
				)
			`, uuid.Must(uuid.NewV7()), bid, svcID, svc.price, svc.minQty)
		}
	}

	_, _ = pool.Exec(ctx, `
		INSERT INTO vouchers (id, code, title, kind, value, max_discount_idr, min_order_idr, new_user_only, active)
		VALUES
			('01900000-0000-7000-8000-000000000301', 'HALOMOE', 'Diskon 30% pesanan pertama', 'percent', 30, 25000, 30000, true, true),
			('01900000-0000-7000-8000-000000000302', 'HEMAT10', 'Potongan Rp10.000', 'flat', 10000, NULL, 50000, false, true),
			('01900000-0000-7000-8000-000000000303', 'CUCI20', 'Diskon 20% maks Rp15.000', 'percent', 20, 15000, 40000, false, true)
		ON CONFLICT (code) DO NOTHING
	`)

	wib := time.FixedZone("WIB", 7*3600)
	todayWIB := time.Now().In(wib)
	for dayOffset := 0; dayOffset < 7; dayOffset++ {
		d := todayWIB.AddDate(0, 0, dayOffset)
		dateStr := d.Format("2006-01-02")
		for _, win := range []struct {
			startHour int
			label     string
		}{
			{10, "10.00–12.00 WIB"},
			{16, "16.00–18.00 WIB"},
		} {
			starts := time.Date(d.Year(), d.Month(), d.Day(), win.startHour, 0, 0, 0, wib).UTC()
			ends := starts.Add(2 * time.Hour)
			cutoff := starts.Add(-90 * time.Minute)
			for _, bid := range branchIDs {
				_, _ = pool.Exec(ctx, `
					INSERT INTO slots (id, branch_id, slot_type, service_date, starts_at, ends_at, cutoff_at, label, max_stops, max_units)
					VALUES ($1, $2, 'both', $3::date, $4, $5, $6, $7, 8, 12)
					ON CONFLICT (branch_id, slot_type, starts_at, ends_at) DO NOTHING
				`, uuid.Must(uuid.NewV7()), bid, dateStr, starts, ends, cutoff, win.label)
			}
		}
	}

	// 5. Seed baseline F5 go-live readiness checklist items
	_, _ = pool.Exec(ctx, `
		INSERT INTO readiness_items (id, category, code, title, status)
		VALUES
			('01900000-0000-7000-8000-000000000601', 'backup_restore', 'RESTORE_DRILL_PRE_PILOT', 'Uji restore backup PostgreSQL ke container terisolasi (T17)', 'pending'),
			('01900000-0000-7000-8000-000000000602', 'security', 'DOKU_SANDBOX_WEBHOOK', 'Verifikasi signature HMAC-SHA256 & idempotency webhook DOKU sandbox (T18)', 'pending'),
			('01900000-0000-7000-8000-000000000603', 'security', 'OWNER_TOTP_ENROLLED', 'Aktifkan MFA TOTP untuk akun Owner dan Pengelola Sistem', 'pending'),
			('01900000-0000-7000-8000-000000000604', 'uat', 'THERMAL_PRINTER_80MM', 'Uji cetak fisik label 80mm + scan QR pada printer cabang', 'pending'),
			('01900000-0000-7000-8000-000000000605', 'uat', 'DEVICE_MATRIX_PWA', 'Uji instalasi & offline PWA pada Android, iPhone Safari, tablet outlet, desktop', 'pending'),
			('01900000-0000-7000-8000-000000000606', 'pilot', 'PILOT_BRANCH_1_SIGNOFF', 'Sign-off operasional pilot cabang pertama sebelum rollout 4 cabang', 'pending'),
			('01900000-0000-7000-8000-000000000607', 'release', 'FOUR_BRANCH_ROLLOUT', 'Validasi master tarif, cakupan, slot, dan isolasi RBAC keempat cabang', 'pending')
		ON CONFLICT (code) DO NOTHING
	`)

	ownerEmail := os.Getenv("LMOE_SEED_OWNER_EMAIL")
	ownerPassword := os.Getenv("LMOE_SEED_OWNER_PASSWORD")
	if ownerEmail != "" && ownerPassword != "" {
		pwHash, err := identity.HashPassword(ownerPassword)
		if err != nil {
			return err
		}
		ownerID := uuid.Must(uuid.NewV7())
		var finalID uuid.UUID
		err = pool.QueryRow(ctx, `
			INSERT INTO users (id, user_type, name, email, password_hash, email_verified_at, active)
			VALUES ($1, 'staff', 'Owner LaundryMoe', $2, $3, now(), true)
			ON CONFLICT DO NOTHING
			RETURNING id
		`, ownerID, ownerEmail, pwHash).Scan(&finalID)
		if err == nil {
			grantID := uuid.Must(uuid.NewV7())
			_, err = pool.Exec(ctx, `
				INSERT INTO user_role_grants (id, user_id, role_id, branch_id, active)
				SELECT $1, $2, id, NULL, true FROM roles WHERE slug = 'builtin-owner'
				ON CONFLICT DO NOTHING
			`, grantID, finalID)
			if err != nil {
				return fmt.Errorf("assign owner role: %w", err)
			}
			logger.Info("seeded initial owner account", "email", ownerEmail)
		}
	}

	logger.Info("seed completed", "branches", len(branchIDs))
	return nil
}

func ptrFloat(v float64) *float64 { return &v }

func runServe(ctx context.Context, cfg config.Config, logger *slog.Logger) error {
	pool, err := db.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	clk := clock.SystemClock{}
	otpSender := identity.NewOTPSender(cfg, logger)
	idSvc, err := identity.NewService(ctx, pool, otpSender, clk, cfg)
	if err != nil {
		return fmt.Errorf("init identity service: %w", err)
	}

	var storage media.ObjectStorage
	var devStorage *media.LocalDevStorage
	if cfg.R2Endpoint != "" && cfg.R2AccessKeyID != "" && cfg.R2SecretAccessKey != "" {
		storage = &media.S3Presigner{
			Endpoint:  cfg.R2Endpoint,
			Bucket:    cfg.R2Bucket,
			Region:    "auto",
			AccessKey: cfg.R2AccessKeyID,
			SecretKey: cfg.R2SecretAccessKey,
			NowFn:     clk.Now,
		}
	} else {
		devStorage = media.NewLocalDevStorage("http://localhost:8080")
		storage = devStorage
	}

	payProvider := buildPaymentProvider(cfg, clk)
	pushSender := buildPushSender(cfg, clk, logger)

	brSvc := branch.NewService(pool, idSvc.Catalog(), clk)
	catSvc := catalog.NewService(pool, idSvc.Catalog(), clk)
	custSvc := customer.NewService(pool, clk)
	mediaSvc := media.NewService(pool, storage, idSvc.Catalog(), clk)
	orderSvc := orders.NewService(pool, brSvc, catSvc, idSvc.Catalog(), clk)
	routeSvc := routing.NewService(pool, idSvc, clk)
	billSvc := billing.NewService(pool, payProvider, idSvc.Catalog(), clk, cfg)
	opsSvc := operations.NewService(pool, billSvc, orderSvc, idSvc.Catalog(), clk)
	handSvc := handover.NewService(pool, orderSvc, idSvc.Catalog(), clk)
	claimSvc := claims.NewService(pool, idSvc.Catalog(), clk)
	notifSvc := notifications.NewService(pool, pushSender, idSvc.Catalog(), clk)
	repSvc := reporting.NewService(pool, idSvc.Catalog(), clk)

	srv := &http.Server{
		Addr: cfg.ListenAddr,
		Handler: server.NewHandler(cfg, pool, server.Services{
			Identity:      idSvc,
			Branch:        brSvc,
			Catalog:       catSvc,
			Customer:      custSvc,
			Media:         mediaSvc,
			DevStorage:    devStorage,
			Orders:        orderSvc,
			Routing:       routeSvc,
			Billing:       billSvc,
			Operations:    opsSvc,
			Handover:      handSvc,
			Claims:        claimSvc,
			Notifications: notifSvc,
			Reporting:     repSvc,
		}, clk, logger),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		logger.Info("lmoe api listening", "addr", cfg.ListenAddr, "env", cfg.Env)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
		}
		close(errCh)
	}()

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
		logger.Info("shutting down api server")
		shutCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
		defer cancel()
		return srv.Shutdown(shutCtx)
	}
}

func buildPaymentProvider(cfg config.Config, clk clock.Clock) billing.PaymentProvider {
	if cfg.DOKUClientID != "" && cfg.DOKUSecretKey != "" {
		return &billing.DOKUHTTPProvider{
			BaseURL:   cfg.DOKUBaseURL,
			ClientID:  cfg.DOKUClientID,
			SecretKey: cfg.DOKUSecretKey,
			NowFn:     clk.Now,
		}
	}
	return &billing.DemoDOKUProvider{NowFn: clk.Now}
}

func buildPushSender(cfg config.Config, clk clock.Clock, logger *slog.Logger) notifications.PushSender {
	if cfg.VAPIDPublicKey != "" && cfg.VAPIDPrivateKey != "" {
		return &notifications.VAPIDPushSender{
			PublicKey:  cfg.VAPIDPublicKey,
			PrivateKey: cfg.VAPIDPrivateKey,
			Subject:    cfg.VAPIDSubject,
			NowFn:      clk.Now,
		}
	}
	return &notifications.LogPushSender{Logger: logger}
}

// withAdvisoryLock prevents duplicate execution across multiple worker replicas using Postgres session advisory locks.
func withAdvisoryLock(ctx context.Context, pool *pgxpool.Pool, lockID int64, fn func(context.Context)) {
	conn, err := pool.Acquire(ctx)
	if err != nil {
		return
	}
	defer conn.Release()

	var acquired bool
	if err := conn.QueryRow(ctx, `SELECT pg_try_advisory_lock($1)`, lockID).Scan(&acquired); err != nil || !acquired {
		return
	}
	defer func() {
		unlockCtx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_, _ = conn.Exec(unlockCtx, `SELECT pg_advisory_unlock($1)`, lockID)
	}()
	fn(ctx)
}

const (
	lockWebPushDispatch   int64 = 740001
	lockDeliveryDeadlines int64 = 740002
	lockDOKUStatusInquiry int64 = 740003
	lockPeriodicCleanup   int64 = 740004
)

func runWorker(ctx context.Context, cfg config.Config, logger *slog.Logger) error {
	pool, err := db.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	clk := clock.SystemClock{}
	idSvc, err := identity.NewService(ctx, pool, identity.NewOTPSender(cfg, logger), clk, cfg)
	if err != nil {
		return err
	}
	billSvc := billing.NewService(pool, buildPaymentProvider(cfg, clk), idSvc.Catalog(), clk, cfg)
	notifSvc := notifications.NewService(pool, buildPushSender(cfg, clk, logger), idSvc.Catalog(), clk)

	logger.Info("lmoe worker started", "env", cfg.Env)
	pushTicker := time.NewTicker(10 * time.Second)
	deadlineTicker := time.NewTicker(1 * time.Minute)
	inquiryTicker := time.NewTicker(2 * time.Minute)
	cleanupTicker := time.NewTicker(5 * time.Minute)
	defer pushTicker.Stop()
	defer deadlineTicker.Stop()
	defer inquiryTicker.Stop()
	defer cleanupTicker.Stop()

	for {
		select {
		case <-ctx.Done():
			logger.Info("lmoe worker stopping gracefully")
			return nil
		case <-pushTicker.C:
			withAdvisoryLock(ctx, pool, lockWebPushDispatch, func(c context.Context) {
				if n, err := notifSvc.ProcessQueuedPush(c); err != nil {
					logger.Warn("web push dispatch failed", "err", err)
				} else if n > 0 {
					logger.Info("dispatched queued web push notifications", "count", n)
				}
			})
		case <-deadlineTicker.C:
			withAdvisoryLock(ctx, pool, lockDeliveryDeadlines, func(c context.Context) {
				// Blueprint §14.4: Evaluate 24h delivery payment deadlines every minute.
				if n, err := billSvc.EvaluateDeliveryDeadlines(c); err != nil {
					logger.Warn("delivery deadline evaluation failed", "err", err)
				} else if n > 0 {
					logger.Info("marked overdue delivery orders as self_pickup_required", "count", n)
				}
			})
		case <-inquiryTicker.C:
			withAdvisoryLock(ctx, pool, lockDOKUStatusInquiry, func(c context.Context) {
				if n, err := billSvc.ReconcilePendingCheckouts(c); err != nil {
					logger.Warn("doku status inquiry reconciliation failed", "err", err)
				} else if n > 0 {
					logger.Info("reconciled pending doku checkouts via status inquiry", "count", n)
				}
			})
		case <-cleanupTicker.C:
			withAdvisoryLock(ctx, pool, lockPeriodicCleanup, func(c context.Context) {
				if _, err := pool.Exec(c, `DELETE FROM idempotency_keys WHERE expires_at < now()`); err != nil {
					logger.Warn("idempotency cleanup failed", "err", err)
				}
				if _, err := pool.Exec(c, `UPDATE media SET status = 'deleted' WHERE status = 'pending' AND expires_at < now()`); err != nil {
					logger.Warn("pending media gc failed", "err", err)
				}
			})
		}
	}
}
