# AccessManagement UI

Target src/workspace/AccessManagement.tsx,access-management.css and optional workspace/access/subcomponents. Ownonlythese; no domain/catalog/Workspace/globalCSS. Defaultexport props `{page:'users'|'roles'|'assignments'|'effective';branchId:string;run:Run}`.

References docs/design-references/mobbin-asana-rbac:tailscale-users,7shifts-assignment,okta-assignment,eventbrite-role. Screenshotreferencesdon'tprovideCSS. Chosentokens:whitecontent,Inter,red#e60023,text#1e1f21,border#edeae9,card6px,panel8px,44pxbuttons,row56px. Clicksearch/filter/dialog/checkbox/preview. Desktop1440table,768wrap,390stack. DarkAsanashell suppliedmain;localcomputedstylesQA later.

## Domain APIs
State.access typesprovided in src/access/types.ts. Catalog moduleCatalog/permissionCatalog/permissionGroups/withRequiredPermissions. Prototype usePrototype,can,usePermission,useAccessContext,getAccessibleBranches,canForUser,saveAccessUser,saveAccessRole,saveRoleAssignment,revokeRoleAssignment,getUserWorkImpact. Pure rbac effectivePermissions,permissionSources withscopeprovenance. NewIDsUUID;scope '*' explicit allbranches. ImpactarrayorderId/code/branchId/reason.

## Users
- Searchname/email,status/role/branch/noaccessfilters,count/reset/chips. users.read readonly;create/update/archive actions permissions. Userdetails identity/grants/effective/actualworkimpact. Onlyreadablebranchesgrantdetails;not allorguserroles leak.
- Assignmentsrowpairsrole+branches,notpermissionsdirectonuser. Staledialog commandsrevalidate,keepformonerror. Activecontextchangesupdateaccessimmediately.

## Roles
- Search/template/status,name/count. Createblank/template/duplicate withpermission;single-role editor name/description/sevenpermissiongroups+module search/checkboxes/CRUDonlycatalog-supported;dependencyreadpermissionsautomaticallyaddedwithvisibleexplanation. Groupselect onlygrantablecapabilities.
- Sticky save/cancel;preview menus/actiongroups,countchanges/affectedusersauthorizedscope. Role renamepreservesauthority. Active toggle via saveAccessRole needsroles.archive. Globaldefinitionsmutationcan(permission,'*');readonlyrolelistspercontext. Comparesecondaryoptional.

## Assignments
- Filteruser/role/branch/status;createedituser+role+multibranches;eachsavedrowexplicitpaired. access.assign perbranch, '*' onlyglobal;previeweffective permissions branch-specific. Revoke historyretained;no task/historydeletion.

## Effective access
- Chooseuser/branch,readonlypermissionsgrouped,source roles and matchinggrants. Noaccessmeaningful. Grantorcan'tgrantmorecapability/scopeheld. Backendnotimplemented,don'tclaimauth.

LocalUIassetslucide. Statesloadingemptyerrorreadonly. Referencecopy verbatimimageonly;LaundryMoelocalized. ExistingModalSheet focus/Escape;44px. npx tsc --noEmit afterdomainlands;directownedfiles,nocommits;reportfiles/tests/screens.
