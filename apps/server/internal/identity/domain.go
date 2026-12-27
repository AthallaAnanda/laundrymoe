package identity

import (
	"context"
	"time"

	"github.com/google/uuid"
)

const (
	AudienceCustomer = "customer"
	AudienceStaff    = "staff"

	CustomerSessionCookie = "lm_c"
	StaffSessionCookie    = "lm_s"
)

type User struct {
	ID              uuid.UUID  `json:"id"`
	UserType        string     `json:"-"`
	Name            string     `json:"name"`
	PhoneE164       *string    `json:"phoneE164,omitempty"`
	Email           *string    `json:"email,omitempty"`
	PasswordHash    *string    `json:"-"`
	PhoneVerifiedAt *time.Time `json:"phoneVerifiedAt,omitempty"`
	EmailVerifiedAt *time.Time `json:"emailVerifiedAt,omitempty"`
	Active          bool       `json:"active"`
	AccessRevision  int        `json:"accessRevision"`
	Version         int        `json:"version"`
	CreatedAt       time.Time  `json:"createdAt"`
}

type Session struct {
	ID            uuid.UUID
	UserID        uuid.UUID
	Audience      string
	CSRFTokenHash []byte
	TOTPVerified  bool
	ExpiresAt     time.Time
}

type PermissionDef struct {
	ID         string   `json:"id"`
	ModuleID   string   `json:"moduleId"`
	ModuleName string   `json:"moduleName"`
	GroupName  string   `json:"groupName"`
	DomainName string   `json:"domainName"`
	Label      string   `json:"label"`
	Kind       string   `json:"kind"`
	IsGlobal   bool     `json:"isGlobal"`
	Requires   []string `json:"requires"`
}

type Role struct {
	ID          uuid.UUID `json:"id"`
	Slug        *string   `json:"slug,omitempty"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	TemplateKey *string   `json:"templateKey,omitempty"`
	Permissions []string  `json:"permissions"`
	Active      bool      `json:"active"`
	Version     int       `json:"version"`
	CreatedAt   time.Time `json:"createdAt"`
}

type RoleAssignment struct {
	ID        uuid.UUID  `json:"id"`
	UserID    uuid.UUID  `json:"userId"`
	RoleID    uuid.UUID  `json:"roleId"`
	RoleName  string     `json:"roleName"`
	Scope     string     `json:"scope"` // "branch" | "global"
	BranchID  *uuid.UUID `json:"branchId"`
	Active    bool       `json:"active"`
	Version   int        `json:"version"`
	CreatedAt time.Time  `json:"createdAt"`
	UpdatedAt time.Time  `json:"updatedAt"`
}

type BranchScopeAccess struct {
	BranchID    uuid.UUID `json:"branchId"`
	BranchName  string    `json:"branchName"`
	Permissions []string  `json:"permissions"`
}

type GrantProvenance struct {
	AssignmentID uuid.UUID  `json:"assignmentId"`
	RoleID       uuid.UUID  `json:"roleId"`
	RoleName     string     `json:"roleName"`
	Scope        string     `json:"scope"`
	BranchID     *uuid.UUID `json:"branchId"`
	Permissions  []string   `json:"permissions"`
}

type EffectiveAccess struct {
	User              User                `json:"user"`
	AccessRevision    int                 `json:"accessRevision"`
	GlobalPermissions []string            `json:"globalPermissions"`
	BranchScopes      []BranchScopeAccess `json:"branchScopes"`
	Provenance        []GrantProvenance   `json:"provenance"`
}

type WorkImpact struct {
	UserID            uuid.UUID `json:"userId"`
	ActiveJobCount    int       `json:"activeJobCount"`
	ActiveRouteCount  int       `json:"activeRouteCount"`
	CustodyOrderCount int       `json:"custodyOrderCount"`
}

// Principal is attached to the request context after session cookie authentication.
type Principal struct {
	Session Session
	User    User
	Access  *EffectiveAccess // populated for staff audience
}

type principalCtxKey struct{}

func WithPrincipal(ctx context.Context, p Principal) context.Context {
	return context.WithValue(ctx, principalCtxKey{}, p)
}

func PrincipalFromContext(ctx context.Context) (Principal, bool) {
	p, ok := ctx.Value(principalCtxKey{}).(Principal)
	return p, ok
}
