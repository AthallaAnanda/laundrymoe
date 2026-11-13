export type InternalUser = { id:string; name:string; email?:string; phone?:string; active:boolean }
export type AccessRole = { id:string; name:string; description:string; permissions:string[]; active:boolean; template?:string }
export type RoleAssignment = { id:string; userId:string; roleId:string; branchIds:string[]; active:boolean; createdAt:string; updatedAt:string }
export type AccessState = { version:number; users:InternalUser[]; roles:AccessRole[]; assignments:RoleAssignment[] }
export type PermissionDefinition = { id:string; label:string; requires?:string[]; kind:'read'|'create'|'update'|'archive'|'action'; global?:boolean }
export type ModuleDefinition = { id:string; name:string; group:string; domain:string; description:string; permissions:PermissionDefinition[] }
