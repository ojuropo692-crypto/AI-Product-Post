import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { MOCK_USERS } from '../lib/currentUser'
import type { Role } from '../types'

const NAV: { role: Role; label: string; to: string }[] = [
  { role: 'enterprise', label: '企业端', to: '/enterprise' },
  { role: 'guarantor', label: '担保端', to: '/guarantor' },
  { role: 'bank', label: '银行端', to: '/bank' },
]

export default function Layout() {
  const { pathname } = useLocation()
  const role = (pathname.split('/')[1] || 'enterprise') as Role
  const me = MOCK_USERS[role]

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="fixed inset-x-0 top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-6">
        <div className="text-lg font-bold text-blue-600">担保业务系统</div>
        <nav className="flex gap-2">
          <span className="text-sm text-gray-500">
            当前操作者：{me.userId}
          </span>
          {NAV.map((item) => (
            <NavLink
              key={item.role}
              to={item.to}
              className={({ isActive }) =>
                `rounded px-3 py-1.5 text-sm ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            className="rounded px-3 py-1.5 text-sm text-gray-500 hover:bg-slate-100"
            onClick={() => {
              if (window.confirm('确定重置演示数据？将恢复为初始状态')) {
                localStorage.removeItem('gz_app')
                location.reload()
              }
            }}
          >
            重置数据
          </button>
        </nav>
      </header>
      <main className="px-6 pt-20">
        <Outlet />
      </main>
    </div>
  )
}
