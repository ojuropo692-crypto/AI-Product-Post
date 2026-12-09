import { useState } from 'react'

export default function ApplyForm() {
  const [contactName, setContactName] = useState('')
  const [amount, setAmount] = useState<number | ''>('')
  const [purpose, setPurpose] = useState('')
  const [termMonths, setTermMonths] = useState<number | ''>('')
  // 下标 0 是营业执照，下标 1 是财务报表。只存文件名。
  const [attachments, setAttachments] = useState<string[]>(['', ''])

  function setAttachment(index: 0 | 1, fileName: string) {
    setAttachments((current) => {
      const next = [current[0] ?? '', current[1] ?? '']
      next[index] = fileName
      return next
    })
  }

  function readNumber(value: string): number | '' {
    return value === '' ? '' : Number(value)
  }

  const form = { contactName, amount, purpose, termMonths, attachments }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-bold text-slate-900">担保业务申请</h1>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">1. 企业与联系人信息</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-sm text-slate-600">企业名称</div>
            <p className="mt-1 text-sm text-slate-900">—</p>
          </div>
          <label className="block text-sm text-slate-600">
            联系人
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">2. 担保申请详情</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-slate-600">
            申请金额（万元）
            <input
              type="number"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={amount}
              onChange={(event) => setAmount(readNumber(event.target.value))}
            />
          </label>
          <label className="block text-sm text-slate-600">
            期望期限（月）
            <input
              type="number"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={termMonths}
              onChange={(event) => setTermMonths(readNumber(event.target.value))}
            />
          </label>
          <label className="block text-sm text-slate-600 sm:col-span-2">
            借款用途
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">3. 资质与报表上传</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-sm text-slate-600">营业执照</div>
            <label className="mt-1 inline-block cursor-pointer rounded border border-slate-300 px-3 py-2 text-sm text-slate-700">
              选择文件
              <input
                type="file"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setAttachment(0, file.name)
                }}
              />
            </label>
            {attachments[0] ? (
              <p className="mt-2 text-sm text-slate-900">{attachments[0]}</p>
            ) : null}
          </div>
          <div>
            <div className="text-sm text-slate-600">财务报表</div>
            <label className="mt-1 inline-block cursor-pointer rounded border border-slate-300 px-3 py-2 text-sm text-slate-700">
              选择文件
              <input
                type="file"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setAttachment(1, file.name)
                }}
              />
            </label>
            {attachments[1] ? (
              <p className="mt-2 text-sm text-slate-900">{attachments[1]}</p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
          onClick={() => console.log('保存草稿', form)}
        >
          保存草稿
        </button>
        <button
          type="button"
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white"
          onClick={() => console.log('提交', form)}
        >
          提交
        </button>
        <button
          type="button"
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
          onClick={() => console.log('撤回', form)}
        >
          撤回
        </button>
      </div>
    </div>
  )
}
