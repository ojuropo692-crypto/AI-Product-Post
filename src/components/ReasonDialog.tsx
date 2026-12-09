import { useEffect, useState } from 'react'

interface ReasonDialogProps {
  open: boolean
  title: string
  placeholder: string
  minLength: number
  onCancel: () => void
  onConfirm: (reason: string) => void
}

export default function ReasonDialog({
  open,
  title,
  placeholder,
  minLength,
  onCancel,
  onConfirm,
}: ReasonDialogProps) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (open) setReason('')
  }, [open])

  if (!open) return null

  const tooShort = reason.trim().length < minLength

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <textarea
          className="mt-4 h-28 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900"
          placeholder={placeholder}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        {tooShort ? (
          <p className="mt-2 text-sm text-gray-500">至少 {minLength} 个字</p>
        ) : null}
        <div className="mt-4 flex justify-end gap-3">
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
            disabled={tooShort}
            onClick={() => onConfirm(reason.trim())}
          >
            确认
          </button>
        </div>
      </div>
    </div>
  )
}
