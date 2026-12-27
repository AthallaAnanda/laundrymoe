package server

import (
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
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
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/reporting"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/routing"
)

type Services struct {
	Identity      *identity.Service
	Branch        *branch.Service
	Catalog       *catalog.Service
	Customer      *customer.Service
	Media         *media.Service
	DevStorage    *media.LocalDevStorage
	Orders        *orders.Service
	Routing       *routing.Service
	Billing       *billing.Service
	Operations    *operations.Service
	Handover      *handover.Service
	Claims        *claims.Service
	Notifications *notifications.Service
	Reporting     *reporting.Service
}

func NewHandler(cfg config.Config, pool *pgxpool.Pool, svcs Services, clk clock.Clock, logger *slog.Logger) http.Handler {
	idHandler := identity.NewHandler(svcs.Identity, cfg, logger)
	brHandler := branch.NewHandler(svcs.Branch, logger)
	catHandler := catalog.NewHandler(svcs.Catalog, logger)
	custHandler := customer.NewHandler(svcs.Customer, logger)
	mediaHandler := media.NewHandler(svcs.Media, logger)
	orderHandler := orders.NewHandler(svcs.Orders, logger)
	routeHandler := routing.NewHandler(svcs.Routing, svcs.Orders, logger)
	billHandler := billing.NewHandler(svcs.Billing, logger)
	opsHandler := operations.NewHandler(svcs.Operations, logger)
	handHandler := handover.NewHandler(svcs.Handover, logger)
	claimHandler := claims.NewHandler(svcs.Claims, logger)
	notifHandler := notifications.NewHandler(svcs.Notifications, logger)
	repHandler := reporting.NewHandler(svcs.Reporting, logger)
	idem := &httpapi.IdempotencyStore{Pool: pool}
	otpLimiter := httpapi.NewRateLimiter(5, 5*time.Minute, clk.Now)
	staffAuthLimiter := httpapi.NewRateLimiter(10, 5*time.Minute, clk.Now)
	coverageLimiter := httpapi.NewRateLimiter(30, time.Minute, clk.Now)
	checkoutLimiter := httpapi.NewRateLimiter(10, time.Minute, clk.Now)

	csrfLookup := func(r *http.Request) ([]byte, bool) {
		p, ok := identity.PrincipalFromContext(r.Context())
		if !ok {
			return nil, false
		}
		return p.Session.CSRFTokenHash, true
	}
	actorScope := func(r *http.Request) string {
		if p, ok := identity.PrincipalFromContext(r.Context()); ok {
			return p.Session.Audience + ":" + p.User.ID.String()
		}
		return "anon"
	}

	// --- Customer Router (app.laundrymoe.id only) ---
	cust := chi.NewRouter()
	cust.Use(httpapi.RequestIDMiddleware, middleware.RealIP, middleware.Recoverer, httpapi.NoStorePrivateAPI)
	if cfg.Env != "production" && svcs.DevStorage != nil {
		cust.Put("/dev-r2/*", svcs.DevStorage.HandleDevPut)
		cust.Get("/dev-r2/*", svcs.DevStorage.HandleDevGet)
	}
	cust.Route("/api/v1", func(r chi.Router) {
		r.With(otpLimiter.Middleware(nil)).Post("/auth/otp/request", idHandler.HandleCustomerOTPRequest)
		r.With(otpLimiter.Middleware(nil)).Post("/auth/otp/verify", idHandler.HandleCustomerOTPVerify)
		r.Get("/branches", brHandler.HandleListPublicBranches)
		r.With(coverageLimiter.Middleware(nil)).Post("/coverage/check", brHandler.HandleCoverageCheck)
		r.Get("/catalog", catHandler.HandleGetCatalog)
		r.Get("/slots", catHandler.HandleListSlots)

		r.Group(func(authed chi.Router) {
			authed.Use(idHandler.SessionMiddleware(identity.AudienceCustomer))
			authed.Use(httpapi.CSRFOriginMiddleware(csrfLookup))
			authed.Use(idem.Middleware(actorScope))

			authed.Post("/auth/logout", idHandler.HandleCustomerLogout)
			authed.Get("/me", idHandler.HandleCustomerMe)
			authed.Post("/estimates", catHandler.HandleCreateEstimate)

			// Pin-first Addresses
			authed.Get("/addresses", custHandler.HandleListAddresses)
			authed.Post("/addresses", custHandler.HandleCreateAddress)
			authed.Patch("/addresses/{addressId}", custHandler.HandleUpdateAddress)
			authed.Delete("/addresses/{addressId}", custHandler.HandleArchiveAddress)

			// Orders, Handover Preference, Realtime Tracking SSE & DOKU Payments
			authed.Get("/orders", orderHandler.HandleListCustomerOrders)
			authed.Post("/orders", orderHandler.HandleCreateCustomerOrder)
			authed.Get("/orders/{orderId}", orderHandler.HandleGetCustomerOrder)
			authed.Post("/orders/{orderId}/reschedule", orderHandler.HandleCustomerReschedule)
			authed.Post("/orders/{orderId}/cancel", orderHandler.HandleCustomerCancel)
			authed.Post("/orders/{orderId}/handover-preference", orderHandler.HandleUpdateHandoverPreference)
			authed.Get("/orders/{orderId}/events", notifHandler.HandleCustomerOrderEvents)
			authed.Get("/orders/{orderId}/invoice", billHandler.HandleGetInvoice)
			authed.With(checkoutLimiter.Middleware(actorScope)).Post("/orders/{orderId}/checkout", billHandler.HandleCreateCheckout)
			authed.Get("/orders/{orderId}/payment", billHandler.HandleGetPayment)

			// Claims, Support, Inbox & Web Push
			authed.Post("/orders/{orderId}/claims", claimHandler.HandleSubmitClaim)
			authed.Post("/claims/{claimId}/reply", claimHandler.HandleCustomerClaimReply)
			authed.Get("/support-requests", claimHandler.HandleCustomerSupportRequests)
			authed.Post("/support-requests", claimHandler.HandleCreateCustomerSupportRequest)
			authed.Get("/notifications", notifHandler.HandleListInbox)
			authed.Post("/notifications/{notificationId}/read", notifHandler.HandleMarkRead)
			authed.Post("/push-subscriptions", notifHandler.HandleRegisterPush)
			authed.Delete("/push-subscriptions", notifHandler.HandleUnregisterPush)

			// Private R2 Media
			authed.Post("/media/upload-intents", mediaHandler.HandleCreateUploadIntent)
			authed.Post("/media/{mediaId}/complete", mediaHandler.HandleCompleteUpload)
			authed.Get("/media/{mediaId}/url", mediaHandler.HandleGetSignedURL)
		})
	})

	// --- Staff Router (staff.laundrymoe.id only) ---
	staff := chi.NewRouter()
	staff.Use(httpapi.RequestIDMiddleware, middleware.RealIP, middleware.Recoverer, httpapi.NoStorePrivateAPI)
	if cfg.Env != "production" && svcs.DevStorage != nil {
		staff.Put("/dev-r2/*", svcs.DevStorage.HandleDevPut)
		staff.Get("/dev-r2/*", svcs.DevStorage.HandleDevGet)
	}
	staff.Route("/api/v1", func(r chi.Router) {
		r.With(staffAuthLimiter.Middleware(nil)).Post("/staff/auth/login", idHandler.HandleStaffLogin)

		r.Group(func(authed chi.Router) {
			authed.Use(idHandler.SessionMiddleware(identity.AudienceStaff))
			authed.Use(httpapi.CSRFOriginMiddleware(csrfLookup))
			authed.Use(idem.Middleware(actorScope))

			// Private R2 Media & shared invoice/payment read
			authed.Post("/media/upload-intents", mediaHandler.HandleCreateUploadIntent)
			authed.Post("/media/{mediaId}/complete", mediaHandler.HandleCompleteUpload)
			authed.Get("/media/{mediaId}/url", mediaHandler.HandleGetSignedURL)
			authed.Get("/orders/{orderId}/invoice", billHandler.HandleGetInvoice)
			authed.Get("/orders/{orderId}/payment", billHandler.HandleGetPayment)

			authed.Route("/staff", func(sr chi.Router) {
				sr.With(staffAuthLimiter.Middleware(actorScope)).Post("/auth/totp/verify", idHandler.HandleStaffTOTPVerify)
				sr.Post("/auth/logout", idHandler.HandleStaffLogout)
				sr.Get("/me/access", idHandler.HandleStaffMeAccess)

				// RBAC Management
				sr.Get("/permissions", idHandler.HandleListPermissions)
				sr.Get("/users", idHandler.HandleListUsers)
				sr.Post("/users", idHandler.HandleCreateUser)
				sr.Post("/users/{userId}/archive", idHandler.HandleArchiveUser)
				sr.Get("/users/{userId}/effective-access", idHandler.HandleUserEffectiveAccess)
				sr.Get("/users/{userId}/work-impact", idHandler.HandleUserWorkImpact)
				sr.Get("/roles", idHandler.HandleListRoles)
				sr.Post("/roles", idHandler.HandleCreateRole)
				sr.Patch("/roles/{roleId}", idHandler.HandleUpdateRole)
				sr.Post("/roles/{roleId}/archive", idHandler.HandleArchiveRole)
				sr.Post("/role-assignments", idHandler.HandleCreateRoleAssignment)
				sr.Post("/role-assignments/{assignmentId}/revoke", idHandler.HandleRevokeRoleAssignment)

				// Branch CRUD & PostGIS Coverage
				sr.Get("/branches", brHandler.HandleListStaffBranches)
				sr.Post("/branches", brHandler.HandleCreateStaffBranch)
				sr.Get("/branches/{branchId}", brHandler.HandleGetStaffBranch)
				sr.Patch("/branches/{branchId}", brHandler.HandleUpdateStaffBranch)
				sr.Post("/branches/{branchId}/archive", brHandler.HandleArchiveStaffBranch)
				sr.Put("/branches/{branchId}/coverage", brHandler.HandleUpdateBranchCoverage)
				sr.Post("/branches/{branchId}/coverage/preview", brHandler.HandlePreviewBranchCoverage)
				sr.Get("/branches/{branchId}/coverage/versions", brHandler.HandleListCoverageVersions)

				// Catalog, Services, Rates, Vehicles, Policies & Slot Capacity
				sr.Get("/services", catHandler.HandleListStaffServices)
				sr.Post("/services", catHandler.HandleCreateStaffService)
				sr.Post("/branch-rates", catHandler.HandleCreateBranchRate)
				sr.Get("/vehicles", catHandler.HandleListVehicles)
				sr.Get("/policies", catHandler.HandleListPolicies)
				sr.Post("/policies", catHandler.HandleCreatePolicy)
				sr.Patch("/slots/{slotId}", catHandler.HandleUpdateSlot)

				// Orders, Intake, Inspection, Production/QC/Packing, Labels, Board SSE
				sr.Get("/orders", orderHandler.HandleListStaffOrders)
				sr.Get("/orders/{orderId}", orderHandler.HandleGetStaffOrder)
				sr.Post("/orders/{orderId}/pickup-reschedule", orderHandler.HandleStaffReschedulePickup)
				sr.Post("/orders/{orderId}/cancel", orderHandler.HandleStaffCancel)
				sr.Post("/orders/{orderId}/receive", opsHandler.HandleReceiveIntake)
				sr.Post("/orders/{orderId}/discrepancy/resolve", opsHandler.HandleResolveDiscrepancy)
				sr.Post("/orders/{orderId}/finalize-inspection", billHandler.HandleFinalizeInspection)
				sr.Post("/orders/{orderId}/jobs/{serviceId}/transition", opsHandler.HandleJobTransition)
				sr.Post("/orders/{orderId}/ready", billHandler.HandleMarkOrderReady)
				sr.Patch("/orders/{orderId}/storage", opsHandler.HandleUpdateStorage)
				sr.Post("/orders/{orderId}/labels/print-request", opsHandler.HandlePrintLabels)
				sr.Get("/containers/{containerCode}", opsHandler.HandleLookupContainer)
				sr.Get("/board/events", notifHandler.HandleStaffBoardEvents)

				// Dispatch, Courier Visits & Handover
				sr.Get("/batches", routeHandler.HandleListBatches)
				sr.Post("/batches", routeHandler.HandleCreateBatch)
				sr.Post("/batches/{batchId}/lock", routeHandler.HandleLockBatch)
				sr.Post("/batches/{batchId}/depart", routeHandler.HandleDepartBatch)
				sr.Post("/batches/{batchId}/cancel", routeHandler.HandleCancelBatch)
				sr.Post("/batches/{batchId}/branch-handover", routeHandler.HandleRouteBranchHandover)
				sr.Get("/courier/visits", routeHandler.HandleListCourierVisits)
				sr.Post("/orders/{orderId}/visits/start", routeHandler.HandleVisitStart)
				sr.Post("/orders/{orderId}/visits/pickup", routeHandler.HandleVisitPickup)
				sr.Post("/orders/{orderId}/visits/deliver", handHandler.HandleCompleteDelivery)
				sr.Post("/orders/{orderId}/visits/fail", routeHandler.HandleVisitFail)
				sr.Post("/orders/{orderId}/delivery-schedule", handHandler.HandleScheduleDelivery)
				sr.Post("/orders/{orderId}/dispatch-release", handHandler.HandleDispatchRelease)
				sr.Post("/orders/{orderId}/dispatch-recall", handHandler.HandleDispatchRecall)
				sr.Post("/orders/{orderId}/failed-return", handHandler.HandleFailedReturn)
				sr.Post("/orders/{orderId}/branch-handover", handHandler.HandleBranchHandover)

				// Finance, Adjustments, Smartlink Reconciliation & Split-Authority Refunds
				sr.Post("/invoices/{invoiceId}/adjustments", billHandler.HandleCreateInvoiceAdjustment)
				sr.Post("/invoices/{invoiceId}/pos-reference", billHandler.HandleRecordPOSReference)
				sr.Get("/reconciliations", billHandler.HandleListReconciliations)
				sr.Post("/reconciliations/{caseId}/resolve", billHandler.HandleResolveReconciliation)
				sr.Get("/refunds", claimHandler.HandleListRefunds)
				sr.Post("/refunds", claimHandler.HandleProposeRefund)
				sr.Post("/refunds/{refundId}/decision", claimHandler.HandleDecideRefund)
				sr.Post("/refunds/{refundId}/execution", claimHandler.HandleExecuteRefund)

				// Claims & Support
				sr.Get("/claims", claimHandler.HandleListStaffClaims)
				sr.Post("/claims/{claimId}/investigate", claimHandler.HandleInvestigateClaim)
				sr.Post("/claims/{claimId}/escalate", claimHandler.HandleEscalateClaim)
				sr.Post("/claims/{claimId}/decide", claimHandler.HandleDecideClaim)
				sr.Post("/support-requests/{requestId}/respond", claimHandler.HandleStaffSupportRespond)

				// Reports, Append-Only Audit, Incidents & Readiness
				sr.Get("/reports/summary", repHandler.HandleReportsSummary)
				sr.Get("/audit-logs", repHandler.HandleAuditLogs)
				sr.Get("/incidents", repHandler.HandleListIncidents)
				sr.Post("/incidents", repHandler.HandleCreateIncident)
				sr.Get("/readiness", repHandler.HandleListReadiness)
			})
		})
	})

	// --- Webhook Router (pay-hook.laundrymoe.id only; HMAC-SHA256 verified) ---
	webhook := chi.NewRouter()
	webhook.Use(httpapi.RequestIDMiddleware, middleware.RealIP, middleware.Recoverer)
	webhook.Post("/webhooks/doku/notifications", billHandler.HandleDOKUWebhook)

	return &httpapi.HostRouter{
		CustomerHost: cfg.CustomerHost,
		StaffHost:    cfg.StaffHost,
		WebhookHost:  cfg.WebhookHost,
		Customer:     cust,
		Staff:        staff,
		Webhook:      webhook,
		Health:       httpapi.NewHealthRouter(pool, clk),
		AllowDevHost: cfg.Env == "development",
	}
}
