import { useEffect, useState } from 'react'

const ONBOARDED_KEY = 'gz_onboarded'
const REPO_URL = 'https://github.com/ojuropo692-crypto/AI-Product-Post'

const STEPS = [
  '点右上角「担保端」→ 看到待办列表',
  '点 apply-pending「查看」→ 填意见 → 点「初审通过」',
  '切到「银行端」→ 这张单出现了',
  '银行「风控通过」填额度 80 → 切回担保端 → 「开具担保单」',
  '故意填 81（超过额度）→ 看红字拦截',
  '「重置数据」可随时恢复',
]

export default function OnboardingGuide() {
  const [open, setOpen] = useState(
    () => localStorage.getItem(ONBOARDED_KEY) !== '1',
  )

  useEffect(() => {
    const original = Storage.prototype.removeItem
    Storage.prototype.removeItem = function (key: string) {
      if (key === 'gz_app') original.call(this, ONBOARDED_KEY)
      return original.call(this, key)
    }
    return () => {
      Storage.prototype.removeItem = original
    }
  }, [])

  if (!open) return null

  function start() {
    localStorage.setItem(ONBOARDED_KEY, '1')
    setOpen(false)
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">30 秒体验路径</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white"
            onClick={start}
          >
            开始体验
          </button>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
          >
            直接看代码
          </a>
        </div>
      </div>
    </div>
  )
}
