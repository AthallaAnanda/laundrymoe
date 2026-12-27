package notifications

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type PushMessage struct {
	Endpoint   string
	P256DH     string
	AuthSecret string
	Title      string
	Body       string
	DeepLink   string
}

// PushSender abstracts VAPID Web Push delivery so tests and pre-VAPID staging run cleanly.
type PushSender interface {
	Send(ctx context.Context, msg PushMessage) error
}

type LogPushSender struct {
	Logger *slog.Logger
}

func (l *LogPushSender) Send(ctx context.Context, msg PushMessage) error {
	l.Logger.InfoContext(ctx, "web push dispatched (log adapter)", "title", msg.Title, "deep_link", msg.DeepLink)
	return nil
}

type NotificationItem struct {
	ID        uuid.UUID  `json:"id"`
	EventKey  string     `json:"eventKey"`
	Title     string     `json:"title"`
	Body      string     `json:"body"`
	DeepLink  string     `json:"deepLink"`
	ReadAt    *time.Time `json:"readAt"`
	CreatedAt time.Time  `json:"createdAt"`
}

type PushSubscriptionInput struct {
	Endpoint   string `json:"endpoint"`
	P256DH     string `json:"p256dh"`
	AuthSecret string `json:"authSecret"`
}

type Service struct {
	pool    *pgxpool.Pool
	sender  PushSender
	catalog *identity.CatalogIndex
	clk     clock.Clock
}

func NewService(pool *pgxpool.Pool, sender PushSender, idCat *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{pool: pool, sender: sender, catalog: idCat, clk: clk}
}

// Enqueue writes deduplicated inbox + web_push outbox rows inside the caller's DB transaction (T16).
// Retries or duplicate calls with the same (recipient, channel, dedupeKey) are safely ignored.
func Enqueue(ctx context.Context, tx pgx.Tx, recipientID uuid.UUID, eventKey, dedupeKey, title, body, deepLink string) error {
	for _, channel := range []string{"inbox", "web_push"} {
		state := "sent"
		if channel == "web_push" {
			state = "queued"
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO notifications (id, recipient_id, event_key, dedupe_key, channel, title, body, deep_link, delivery_state)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			ON CONFLICT (recipient_id, channel, dedupe_key) DO NOTHING
		`, uuid.Must(uuid.NewV7()), recipientID, eventKey, dedupeKey, channel, title, body, deepLink, state); err != nil {
			return err
		}
	}
	return nil
}

// ProcessQueuedPush dispatches pending web_push rows via FOR UPDATE SKIP LOCKED (T16 crash recovery).
func (s *Service) ProcessQueuedPush(ctx context.Context) (int, error) {
	dispatched := 0
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT n.id, n.title, n.body, n.deep_link, ps.endpoint, ps.p256dh, ps.auth_secret
			FROM notifications n
			JOIN push_subscriptions ps ON ps.user_id = n.recipient_id
			WHERE n.channel = 'web_push' AND n.delivery_state = 'queued'
			ORDER BY n.created_at ASC
			FOR UPDATE OF n SKIP LOCKED
			LIMIT 50
		`)
		if err != nil {
			return err
		}
		type item struct {
			id uuid.UUID
			m  PushMessage
		}
		var batch []item
		for rows.Next() {
			var it item
			if err := rows.Scan(&it.id, &it.m.Title, &it.m.Body, &it.m.DeepLink, &it.m.Endpoint, &it.m.P256DH, &it.m.AuthSecret); err != nil {
				rows.Close()
				return err
			}
			batch = append(batch, it)
		}
		rows.Close()

		for _, it := range batch {
			if err := s.sender.Send(ctx, it.m); err != nil {
				if errors.Is(err, ErrSubscriptionGone) {
					_, _ = tx.Exec(ctx, `DELETE FROM push_subscriptions WHERE endpoint = $1`, it.m.Endpoint)
					_, _ = tx.Exec(ctx, `UPDATE notifications SET delivery_state = 'failed' WHERE id = $1`, it.id)
				}
				// Leave queued on transient error so next worker tick retries cleanly without duplicates.
				continue
			}
			if _, err := tx.Exec(ctx, `UPDATE notifications SET delivery_state = 'sent' WHERE id = $1`, it.id); err != nil {
				return err
			}
			dispatched++
		}
		return nil
	})
	return dispatched, err
}

func (s *Service) ListInbox(ctx context.Context, userID uuid.UUID, limit int) ([]NotificationItem, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, event_key, title, body, deep_link, read_at, created_at
		FROM notifications
		WHERE recipient_id = $1 AND channel = 'inbox'
		ORDER BY created_at DESC
		LIMIT $2
	`, userID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []NotificationItem{}
	for rows.Next() {
		var n NotificationItem
		if err := rows.Scan(&n.ID, &n.EventKey, &n.Title, &n.Body, &n.DeepLink, &n.ReadAt, &n.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, n)
	}
	return out, rows.Err()
}

func (s *Service) MarkRead(ctx context.Context, userID, notificationID uuid.UUID) error {
	tag, err := s.pool.Exec(ctx, `
		UPDATE notifications SET read_at = $3
		WHERE id = $1 AND recipient_id = $2 AND channel = 'inbox' AND read_at IS NULL
	`, notificationID, userID, s.clk.Now())
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return httpapi.NotFound("NOTIFICATION_NOT_FOUND", "Notifikasi tidak ditemukan.")
	}
	return nil
}

func (s *Service) RegisterPushSubscription(ctx context.Context, principal identity.Principal, in PushSubscriptionInput, ua string) error {
	if in.Endpoint == "" || in.P256DH == "" || in.AuthSecret == "" {
		return httpapi.Unprocessable("INVALID_SUBSCRIPTION", "Data subscription Web Push tidak lengkap.", nil)
	}
	_, err := s.pool.Exec(ctx, `
		INSERT INTO push_subscriptions (id, user_id, audience, endpoint, p256dh, auth_secret, user_agent, last_used_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		ON CONFLICT (endpoint) DO UPDATE SET
			user_id = EXCLUDED.user_id,
			audience = EXCLUDED.audience,
			p256dh = EXCLUDED.p256dh,
			auth_secret = EXCLUDED.auth_secret,
			last_used_at = EXCLUDED.last_used_at
	`, uuid.Must(uuid.NewV7()), principal.User.ID, principal.Session.Audience, in.Endpoint, in.P256DH, in.AuthSecret, ua, s.clk.Now())
	return err
}

func (s *Service) UnregisterPushSubscription(ctx context.Context, userID uuid.UUID, endpoint string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2`, userID, endpoint)
	return err
}

type SSEEvent struct {
	ID        int64
	EventType string
	Data      string
}

func (s *Service) PollCustomerOrderEvents(ctx context.Context, customerID, orderID uuid.UUID, afterID int64) ([]SSEEvent, error) {
	var ownerID uuid.UUID
	if err := s.pool.QueryRow(ctx, `SELECT customer_id FROM orders WHERE id = $1`, orderID).Scan(&ownerID); err != nil || ownerID != customerID {
		return nil, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, event_type, payload, occurred_at
		FROM order_events
		WHERE order_id = $1 AND customer_visible = true AND id > $2
		ORDER BY id ASC
		LIMIT 50
	`, orderID, afterID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSSEEvents(rows)
}

func (s *Service) PollStaffBoardEvents(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, afterID int64) ([]SSEEvent, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "orders.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin orders.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "orders.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT id, event_type, payload, occurred_at
			FROM order_events WHERE id > $1 ORDER BY id ASC LIMIT 50
		`, afterID)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT id, event_type, payload, occurred_at
			FROM order_events WHERE branch_id = ANY($1) AND id > $2 ORDER BY id ASC LIMIT 50
		`, branches, afterID)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSSEEvents(rows)
}

func scanSSEEvents(rows pgx.Rows) ([]SSEEvent, error) {
	out := []SSEEvent{}
	for rows.Next() {
		var id int64
		var evType string
		var payload json.RawMessage
		var occurredAt time.Time
		if err := rows.Scan(&id, &evType, &payload, &occurredAt); err != nil {
			return nil, err
		}
		wrapped, _ := json.Marshal(map[string]any{
			"id":         id,
			"eventType":  evType,
			"payload":    payload,
			"occurredAt": occurredAt,
		})
		out = append(out, SSEEvent{ID: id, EventType: evType, Data: string(wrapped)})
	}
	return out, rows.Err()
}

func FormatSSE(ev SSEEvent) string {
	return fmt.Sprintf("id: %d\nevent: %s\ndata: %s\n\n", ev.ID, ev.EventType, ev.Data)
}
