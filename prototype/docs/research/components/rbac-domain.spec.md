# RBAC application/domain adapter

Targets src/access/rbac.ts,src/prototype.ts,src/workflow.ts,domain tests. No UI/CSS/App/catalog/types edits. Pure types/catalog foundation provided. Appearance/assets/responsive N/A; interaction command/state.

## Required API (prototype exports)
- State.access:AccessState required after migration. Types in src/access/types.ts. Additive scoped assignments, defaultdeny. '*' explicit allbranches; organization mutation requires wildcard. 'all' UI means authorized aggregation, neverpermissionwildcard.
- `can(permission:string,branchId?:string):boolean`;defaultcontextbranch. `canForUser(userId,permission,branchId):boolean`;`getAccessibleBranches(userId?:string):string[]`;`getAccessState():AccessState`;`usePermission(permission,branchId?):boolean`;`useAccessContext():{userId?:string;branchId:string;revision:number}` reactive context.
- `setStaffContext({role?:Role,branchId,staffId?})`: role hint never selects an identity or grants permission. Explicit staffId is required for every internal action, including Owner/System; a missing ID defaults to deny. activeStaff resolves the active access user, not role/home-branch equality.
- `saveAccessUser(user:InternalUser)`;`saveAccessRole(role:AccessRole)`;`saveRoleAssignment(grant:RoleAssignment)`;`revokeRoleAssignment(id:string)`;`getUserWorkImpact(userId:string):{orderId:string;code:string;branchId:string;reason:string}[]`. UIUUIDnewIDs. Rejectescalation,unknownpermissionIDs/scope,deps/stalechanges. Lastwildcardaccessadminprotect.
- `reassignProductionJob(orderId,serviceId,userId)` production.assign;`reassignBatch(batchId,courierId,reason)` dispatch.update/notdeparted/recallreleasedpackagesfirst.
- Pure rbac.ts exports `effectivePermissions(access,userId,branchId):string[]`, `permissionSources(access,userId,permission,branchId):{assignmentId:string;roleId:string;roleName:string;branchIds:string[]}[]`, `migrateAccess(legacyStaff,branchIds,existing?)`, `accessCan(...)`. BuiltinroleIDs builtin-admin/operator/courier/owner/system;usersdina,bima,andi,checker,nadia,satria. Preservealllegacy data andneverreseeddemo grantsaftermigration.

## Commands/invariants
- Replace ALL role guards with actualbranchpermission. Keep assignment/count/proof/slot/QC/24h/business transitions. Worker canownQC.
- updateOrder guards changedfieldspecificpermissions;genericcountedcustodybypassforbidden. inspection.finalize generatesinvoice withoutinvoices.read requirement. Customerownership/payment pathsremain.
- private commit/changeInternal trusted customer/payment/validatedwrites. Publicchange forbid forgedorders/batches/staff/access/audit;onlyconfig afterexactperms slots scheduling.update,master percategorycreate/update/archive,incidentscreate/updateglobal,checksreadiness.updateglobal. CalleractorDOKUnobypass.
- validateClaim/BagDiscrepancy mayacceptpermissioncallback; runtimepermissions authoritative; oldtestsignaturescompatible. claims.investigate/escalate/decide andrefunds.propose/approve/record independent.
- Jobstep uses production.start/complete,qc.inspect/rework/approve_rework,packing.confirm. PackedpassedQC state doesn'trequireqc.inspect unlessrecordingfreshQCwithpacking. Drivereligibility canForUser visits.execute onbranchnotStaff.role. visits.fail ownroute too. Revocation retainswork/custody and impact.
- labels.print vsreprint verifyaudit. Actorauditcurrentuserid/name. exportsoptional3rdpermission defaultreports.export, auditexplicit audit.export;UIonlyauthorizedprojectionexport.
- Recovery after driver permission changes: receiveUnconfirmedCourierReturn(orderId,count,reason) requires handover.return, active departed route/courier custody/exact packages and records failed-return rather than delivery success. interruptPickupVisit(orderId,slotId,reason) requires scheduling.pickup, active uncollected visit/customer custody/available slot; closes old visit and preserves physical history. Both are command-only, audited, scoped and do not move readiness/deadline.
- Masterconfigs sandbox stilllabeled;no fictitiousnewCRUDtransactionfeature. Role defs global mutation onlywildcard grant;branchbound grantormay assignonlycapabilitiesandscopeheld,not mutate definitionsglobal.

## Verification
Tests multi-rolebranches,noncrossproduct,rename,deactivate/revokeimmediate,missingpermnounitmutation,delegation/unknown/deps,lastadmin,ownQC/customrolejourney,publicchangebypass,migration,exports. Updatelegacytestsetup to fixtures insteadofpublic arbitrarychange. npx tsc --noEmit + targetedtests/npmtest. Directownedfiles/no git. ReportAPIs/results/gaps.
