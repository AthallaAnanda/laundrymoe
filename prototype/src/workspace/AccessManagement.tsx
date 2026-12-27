import { UsersView } from './access/UsersView'
import { RolesView } from './access/RolesView'
import { AssignmentsView } from './access/AssignmentsView'
import { EffectiveView } from './access/EffectiveView'
import type { AccessPage, ViewProps } from './access/shared'
import './access-management.css'

export default function AccessManagement({ page, branchId, run }: ViewProps & { page: AccessPage }) {
  return <div className={`access-management${page==='roles'?' ws-workspace ws-roles-workspace':page==='users'?' ws-workspace ws-users-workspace':page==='assignments'?' ws-workspace ws-assignments-workspace':''}`} data-access-page={page}>
    {page === 'users' && <UsersView branchId={branchId} run={run} />}
    {page === 'roles' && <RolesView branchId={branchId} run={run} />}
    {page === 'assignments' && <AssignmentsView branchId={branchId} run={run} />}
    {page === 'effective' && <EffectiveView branchId={branchId} run={run} />}
  </div>
}
