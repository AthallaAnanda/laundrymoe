package identity

import (
	"testing"

	"github.com/google/uuid"
)

func sampleCatalog() *CatalogIndex {
	return NewCatalogIndex([]PermissionDef{
		{ID: "orders.read", Kind: "read"},
		{ID: "production.read", Kind: "read", Requires: []string{"orders.read"}},
		{ID: "qc.read", Kind: "read", Requires: []string{"orders.read", "production.read"}},
		{ID: "qc.inspect", Kind: "action", Requires: []string{"qc.read", "production.read", "orders.read"}},
		{ID: "roles.read", Kind: "read"},
		{ID: "roles.create", Kind: "create", Requires: []string{"roles.read"}, IsGlobal: true},
		{ID: "access.assign", Kind: "action", Requires: []string{"roles.read"}},
	})
}

func TestPermissionClosureExpandsDependenciesAndRejectsUnknown(t *testing.T) {
	cat := sampleCatalog()
	closed, err := cat.PermissionClosure([]string{"qc.inspect"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	expected := []string{"orders.read", "production.read", "qc.inspect", "qc.read"}
	if len(closed) != len(expected) {
		t.Fatalf("expected %v, got %v", expected, closed)
	}
	for i := range expected {
		if closed[i] != expected[i] {
			t.Fatalf("mismatch at %d: expected %s, got %s", i, expected[i], closed[i])
		}
	}

	if _, err := cat.PermissionClosure([]string{"nonexistent.perm"}); err == nil {
		t.Fatalf("expected error for unknown permission")
	}
}

// T03: Cross-branch isolation & role-branch non-mixing + global-only permission protection.
func TestCrossBranchIsolationAndGlobalScope(t *testing.T) {
	cat := sampleCatalog()
	branchA := uuid.Must(uuid.NewV7())
	branchB := uuid.Must(uuid.NewV7())
	userID := uuid.Must(uuid.NewV7())
	roleOpID := uuid.Must(uuid.NewV7())
	roleGlobalTryID := uuid.Must(uuid.NewV7())

	user := User{ID: userID, Active: true, AccessRevision: 1}
	roles := map[uuid.UUID]Role{
		roleOpID:        {ID: roleOpID, Name: "Operator", Active: true, Permissions: []string{"qc.inspect"}},
		roleGlobalTryID: {ID: roleGlobalTryID, Name: "RoleAdmin", Active: true, Permissions: []string{"roles.create"}},
	}
	grants := []RoleAssignment{
		{ID: uuid.Must(uuid.NewV7()), UserID: userID, RoleID: roleOpID, Scope: "branch", BranchID: &branchA, Active: true},
		// Even if a role containing a global-only permission is assigned to a single branch, it MUST NOT grant roles.create.
		{ID: uuid.Must(uuid.NewV7()), UserID: userID, RoleID: roleGlobalTryID, Scope: "branch", BranchID: &branchA, Active: true},
	}

	acc := cat.ComputeEffectiveAccess(user, grants, roles, map[uuid.UUID]string{branchA: "Surabaya Pusat", branchB: "Surabaya Timur"})

	if !cat.Can(acc, "qc.inspect", &branchA) {
		t.Fatalf("expected qc.inspect allowed on branchA")
	}
	if cat.Can(acc, "qc.inspect", &branchB) {
		t.Fatalf("T03 violation: branchA grant leaked into branchB")
	}
	if cat.Can(acc, "roles.create", &branchA) || cat.Can(acc, "roles.create", nil) {
		t.Fatalf("global-only permission roles.create must never be granted by a concrete branch grant")
	}
}

func TestDelegationCeiling(t *testing.T) {
	cat := sampleCatalog()
	branchA := uuid.Must(uuid.NewV7())
	branchB := uuid.Must(uuid.NewV7())
	grantorID := uuid.Must(uuid.NewV7())
	roleID := uuid.Must(uuid.NewV7())

	grantor := cat.ComputeEffectiveAccess(
		User{ID: grantorID, Active: true},
		[]RoleAssignment{{ID: uuid.Must(uuid.NewV7()), UserID: grantorID, RoleID: roleID, Scope: "branch", BranchID: &branchA, Active: true}},
		map[uuid.UUID]Role{roleID: {ID: roleID, Active: true, Permissions: []string{"orders.read", "access.assign"}}},
		map[uuid.UUID]string{branchA: "A"},
	)

	if err := cat.CheckDelegationCeiling(grantor, []string{"orders.read"}, &branchA); err != nil {
		t.Fatalf("expected delegating held permission on held branch to pass: %v", err)
	}
	if err := cat.CheckDelegationCeiling(grantor, []string{"orders.read"}, &branchB); err == nil {
		t.Fatalf("expected delegating onto unheld branchB to fail")
	}
	if err := cat.CheckDelegationCeiling(grantor, []string{"qc.inspect"}, &branchA); err == nil {
		t.Fatalf("expected delegating unheld permission qc.inspect to fail")
	}
}

func TestPasswordAndPhoneHelpers(t *testing.T) {
	hash, err := HashPassword("s3cr3t-laundrymoe!")
	if err != nil {
		t.Fatalf("hash failed: %v", err)
	}
	if !VerifyPassword("s3cr3t-laundrymoe!", hash) {
		t.Fatalf("expected valid password to verify")
	}
	if VerifyPassword("wrong-password", hash) {
		t.Fatalf("expected wrong password to fail")
	}

	got, err := NormalizeIndonesianPhone("0812-3456-7890")
	if err != nil || got != "+6281234567890" {
		t.Fatalf("expected +6281234567890, got %q (err=%v)", got, err)
	}
}
