import type { Role, SysUser } from '../types'

/** 顶栏角色切换用的固定 mock 用户。不做登录、token、持久化。 */
export const MOCK_USERS: Record<Role, SysUser> = {
  enterprise: { userId: 'u-ent-001', enterpriseId: 'ent-001', userType: 'enterprise' },
  guarantor: { userId: 'u-gua-001', userType: 'guarantor' },
  bank: { userId: 'u-bank-001', userType: 'bank' },
}
