import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StatusTag from '../../components/StatusTag'
import { MOCK_USERS } from '../../lib/currentUser'
import { useAppStore } from '../../store/useAppStore'

function amountText(amount: number | null | undefined): string {
  if (amount == null) return '—'
  return `${amount} 万元`
}

export default function ReviewList() {
  const navigate = useNavigate()
  const me = MOCK_USERS.bank
  const [scope, setScope] = useState<'todo' | 'all'>('todo')
  const applies = useAppStore((state) => state.applies)
  const todos = applies.filter((apply) => {
    if (me.userType !== 'bank') return false
    if (scope === 'todo') {
      // 对应 PRD（三）3.2 环节级隔离：进入「银行风控中」才进银行待办，离开该状态即从待办移出。
      return apply.status === 'BANK_REVIEWING'
    }
    return apply.everPushedToBank === true
  })

  return (
    <div className="mx-auto max-w-6xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">银行端单据</h1>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          className={`rounded px-3 py-1.5 text-sm ${
            scope === 'todo' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
          }`}
          onClick={() => setScope('todo')}
        >
          待办
        </button>
        <button
          type="button"
          className={`rounded px-3 py-1.5 text-sm ${
            scope === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
          }`}
          onClick={() => setScope('all')}
        >
          全部
        </button>
      </div>
      {todos.length === 0 ? (
        <p className="mt-4 text-slate-500">暂无单据</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium">单号</th>
              <th className="px-3 py-2 font-medium">企业ID</th>
              <th className="px-3 py-2 font-medium">申请金额</th>
              <th className="px-3 py-2 font-medium">状态</th>
              <th className="px-3 py-2 font-medium">更新时间</th>
              <th className="px-3 py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {todos.map((apply) => (
              <tr key={apply.applyId} className="border-b border-slate-100">
                <td className="px-3 py-2 text-slate-900">{apply.applyId}</td>
                <td className="px-3 py-2 text-slate-900">{apply.enterpriseId}</td>
                <td className="px-3 py-2 text-slate-900">{amountText(apply.amount)}</td>
                <td className="px-3 py-2">
                  <StatusTag status={apply.status} closedResult={apply.closedResult} />
                </td>
                <td className="px-3 py-2 text-slate-700">
                  {new Date(apply.updatedAt).toLocaleString('zh-CN')}
                </td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    className="rounded border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700"
                    onClick={() => navigate(`/bank/apply/${apply.applyId}`)}
                  >
                    查看
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
