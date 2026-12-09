// types/index.ts
// 本期只做角色级权限；RBAC 授权关系（user_role / role / role_permission / permission）
// 属二期，见 docs/scope.md No.23-26，本期不建类型、不建文件
export type Role = 'enterprise' | 'guarantor' | 'bank';