import { endOfMonth, format, isWithinInterval, startOfMonth } from 'date-fns'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'
import type { MoneyEntryType } from '@/types'

const SECTIONS: { key: MoneyEntryType; label: string }[] = [
  { key: 'income', label: 'Income' },
  { key: 'expense', label: 'Expenses' },
  { key: 'reimbursement', label: 'Reimbursement Claims' },
]

export function MoneyPage() {
  const { moneyEntries, addMoneyEntry } = useAppStore()
  const [section, setSection] = useState<MoneyEntryType>('income')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ category: '', amount: '', description: '', date: format(new Date(), 'yyyy-MM-dd') })

  const now = new Date()
  const monthEntries = useMemo(() => moneyEntries.filter((e) => isWithinInterval(new Date(e.date), { start: startOfMonth(now), end: endOfMonth(now) })), [moneyEntries]) // eslint-disable-line react-hooks/exhaustive-deps

  const totals = SECTIONS.reduce<Record<string, number>>((acc, s) => {
    acc[s.key] = monthEntries.filter((e) => e.type === s.key).reduce((sum, e) => sum + e.amount, 0)
    return acc
  }, {})

  const list = moneyEntries.filter((e) => e.type === section).sort((a, b) => b.date.localeCompare(a.date))

  function submit() {
    if (!form.category || !form.amount) return
    addMoneyEntry({
      type: section, category: form.category, amount: Number(form.amount), description: form.description,
      date: form.date, claimStatus: section === 'reimbursement' ? 'pending' : undefined,
    })
    setForm({ category: '', amount: '', description: '', date: format(new Date(), 'yyyy-MM-dd') })
    setAdding(false)
  }

  return (
    <div className="p-5">
      <h1 className="mb-4 text-lg font-semibold tracking-tight">Money</h1>

      <div className="mb-4 grid grid-cols-3 gap-3">
        {SECTIONS.map((s) => (
          <div key={s.key} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
            <p className="text-xs text-[var(--color-text-muted)]">{s.label} (this month)</p>
            <p className="text-xl font-semibold">${totals[s.key]?.toFixed(2) ?? '0.00'}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between border-b border-[var(--color-border)]">
        <div className="flex gap-1">
          {SECTIONS.map((s) => (
            <button key={s.key} onClick={() => setSection(s.key)} className={cx('border-b-2 px-3 py-2 text-sm', section === s.key ? 'border-[var(--color-accent)] font-medium' : 'border-transparent text-[var(--color-text-muted)]')}>{s.label}</button>
          ))}
        </div>
        <button onClick={() => setAdding(true)} className="mb-1 flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface)]"><Plus size={13} /> Add entry</button>
      </div>

      {adding && (
        <div className="mb-3 grid grid-cols-5 gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
          <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-sm" />
          <input type="number" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-sm" />
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-sm" />
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-sm" />
          <button onClick={submit} className="rounded-md bg-[var(--color-accent)] text-sm font-medium text-[var(--color-surface)]">Save</button>
        </div>
      )}

      <div className="space-y-1.5">
        {list.length === 0 && <p className="text-sm text-[var(--color-text-faint)]">No entries yet.</p>}
        {list.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm">
            <span className="font-medium">{e.category}</span>
            {e.description && <span className="text-[var(--color-text-muted)]">{e.description}</span>}
            <span className="ml-auto text-[var(--color-text-faint)]">{e.date}</span>
            <span className="font-semibold">${e.amount.toFixed(2)}</span>
            {e.claimStatus && <span className="rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[10px] capitalize text-[var(--color-text-muted)]">{e.claimStatus}</span>}
          </div>
        ))}
      </div>
    </div>
  )
}
