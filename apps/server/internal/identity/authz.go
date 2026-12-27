package identity

import (
	"fmt"
	"slices"
	"sort"

	"github.com/google/uuid"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

// CatalogIndex provides O(1) lookup over the authoritative 99-permission catalog.
type CatalogIndex struct {
	ByID map[string]PermissionDef
}

func NewCatalogIndex(defs []PermissionDef) *CatalogIndex {
	m := make(map[string]PermissionDef, len(defs))
	for _, d := range defs {
		m[d.ID] = d
	}
	return &CatalogIndex{ByID: m}
}

// PermissionClosure validates that every requested permission ID exists in the catalog
// and returns the sorted transitive closure including all prerequisite permissions.
func (c *CatalogIndex) PermissionClosure(ids []string) ([]string, error) {
	seen := make(map[string]struct{}, len(ids))
	var visit func(id string) error
	visit = func(id string) error {
		def, ok := c.ByID[id]
		if !ok {
			return httpapi.Unprocessable("UNKNOWN_PERMISSION", fmt.Sprintf("Permission tidak dikenal: %s", id), nil)
		}
		if _, done := seen[id]; done {
			return nil
		}
		seen[id] = struct{}{}
		for _, req := range def.Requires {
			if err := visit(req); err != nil {
				return err
			}
		}
		return nil
	}
	for _, id := range ids {
		if err := visit(id); err != nil {
			return nil, err
		}
	}
	out := make([]string, 0, len(seen))
	for id := range seen {
		out = append(out, id)
	}
	sort.Strings(out)
	return out, nil
}

// ComputeEffectiveAccess mirrors src/access/rbac.ts strictly on the server:
// - Only active users, active roles, and active grants participate.
// - Global-only permissions (IsGlobal == true) are ONLY granted by global ('*') assignments.
// - Role-branch pairs are never mixed across assignments.
func (c *CatalogIndex) ComputeEffectiveAccess(
	user User,
	grants []RoleAssignment,
	rolesByID map[uuid.UUID]Role,
	branchNames map[uuid.UUID]string,
) EffectiveAccess {
	res := EffectiveAccess{
		User:              user,
		AccessRevision:    user.AccessRevision,
		GlobalPermissions: []string{},
		BranchScopes:      []BranchScopeAccess{},
		Provenance:        []GrantProvenance{},
	}
	if !user.Active {
		return res
	}

	globalSet := map[string]struct{}{}
	branchSets := map[uuid.UUID]map[string]struct{}{}

	for _, g := range grants {
		if !g.Active {
			continue
		}
		role, ok := rolesByID[g.RoleID]
		if !ok || !role.Active {
			continue
		}
		closed, err := c.PermissionClosure(role.Permissions)
		if err != nil {
			continue
		}

		applied := make([]string, 0, len(closed))
		if g.BranchID == nil {
			for _, pid := range closed {
				globalSet[pid] = struct{}{}
				applied = append(applied, pid)
			}
		} else {
			bid := *g.BranchID
			if branchSets[bid] == nil {
				branchSets[bid] = map[string]struct{}{}
			}
			for _, pid := range closed {
				if def, exists := c.ByID[pid]; exists && def.IsGlobal {
					// Organization-wide permissions cannot be authorized by a concrete branch grant.
					continue
				}
				branchSets[bid][pid] = struct{}{}
				applied = append(applied, pid)
			}
		}

		res.Provenance = append(res.Provenance, GrantProvenance{
			AssignmentID: g.ID,
			RoleID:       role.ID,
			RoleName:     role.Name,
			Scope:        g.Scope,
			BranchID:     g.BranchID,
			Permissions:  applied,
		})
	}

	// Global grants also apply non-global permissions to every active branch listed in branchNames.
	for pid := range globalSet {
		res.GlobalPermissions = append(res.GlobalPermissions, pid)
	}
	sort.Strings(res.GlobalPermissions)

	branchIDs := make([]uuid.UUID, 0, len(branchSets))
	for bid := range branchSets {
		branchIDs = append(branchIDs, bid)
	}
	slices.SortFunc(branchIDs, func(a, b uuid.UUID) int {
		if a.String() < b.String() {
			return -1
		}
		if a.String() > b.String() {
			return 1
		}
		return 0
	})

	for _, bid := range branchIDs {
		perms := make([]string, 0, len(branchSets[bid]))
		for pid := range branchSets[bid] {
			perms = append(perms, pid)
		}
		sort.Strings(perms)
		res.BranchScopes = append(res.BranchScopes, BranchScopeAccess{
			BranchID:    bid,
			BranchName:  branchNames[bid],
			Permissions: perms,
		})
	}

	return res
}

// Can checks whether the effective access authorizes permissionID on branchID (nil = global '*').
func (c *CatalogIndex) Can(access EffectiveAccess, permissionID string, branchID *uuid.UUID) bool {
	def, ok := c.ByID[permissionID]
	if !ok || !access.User.Active {
		return false
	}
	// Global-only permission always requires global scope.
	if def.IsGlobal || branchID == nil {
		return slices.Contains(access.GlobalPermissions, permissionID)
	}
	// A global grant covers all branches.
	if slices.Contains(access.GlobalPermissions, permissionID) {
		return true
	}
	for _, scope := range access.BranchScopes {
		if scope.BranchID == *branchID {
			return slices.Contains(scope.Permissions, permissionID)
		}
	}
	return false
}

// Require returns a 403 AppError when the caller lacks permissionID on branchID.
func (c *CatalogIndex) Require(access EffectiveAccess, permissionID string, branchID *uuid.UUID) error {
	if !c.Can(access, permissionID, branchID) {
		return httpapi.Forbidden("PERMISSION_DENIED", fmt.Sprintf("Izin %s tidak tersedia pada cakupan ini.", permissionID))
	}
	return nil
}

// CheckDelegationCeiling ensures a grantor never grants permissions or branch scopes they do not hold.
func (c *CatalogIndex) CheckDelegationCeiling(grantor EffectiveAccess, targetPermissions []string, targetBranchID *uuid.UUID) error {
	for _, pid := range targetPermissions {
		if !c.Can(grantor, pid, targetBranchID) {
			return httpapi.Forbidden("DELEGATION_CEILING_EXCEEDED", fmt.Sprintf("Anda tidak dapat memberikan izin %s di luar kewenangan Anda.", pid))
		}
	}
	return nil
}

// AuthorizedBranchIDs returns (isGlobal, concreteBranchIDs) for a given read permission.
func (c *CatalogIndex) AuthorizedBranchIDs(access EffectiveAccess, permissionID string) (bool, []uuid.UUID) {
	if !access.User.Active {
		return false, nil
	}
	if slices.Contains(access.GlobalPermissions, permissionID) {
		return true, nil
	}
	var out []uuid.UUID
	for _, s := range access.BranchScopes {
		if slices.Contains(s.Permissions, permissionID) {
			out = append(out, s.BranchID)
		}
	}
	return false, out
}
