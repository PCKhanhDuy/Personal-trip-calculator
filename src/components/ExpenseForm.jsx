import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCheck, CircleDollarSign, PlusCircle, Save, Square, Tag, Wallet, X } from 'lucide-react'
import { Avatar, Button, Card, Input, Label, Select } from './ui.jsx'
import { formatVND, parseAmount } from '../lib/money.js'

const EMPTY = { title: '', amount: '', payerId: '', participantIds: [] }

export default function ExpenseForm({ people, editing, onSubmit, onCancelEdit }) {
  const [form, setForm] = useState(EMPTY)
  const allIds = useMemo(() => people.map((p) => p.id), [people])

  // Bấm "Sửa" ở danh sách thì nạp khoản chi đó vào form; huỷ thì về mặc định (chọn tất cả)
  useEffect(() => {
    setForm(
      editing
        ? {
            title: editing.title,
            amount: String(editing.amount),
            payerId: editing.payerId || '',
            participantIds: editing.participantIds,
          }
        : { ...EMPTY, participantIds: allIds }
    )
  }, [editing, allIds])

  const amount = useMemo(() => parseAmount(form.amount), [form.amount])
  const chosen = form.participantIds.filter((id) => allIds.includes(id))
  const share = chosen.length ? amount / chosen.length : 0
  const canSubmit = form.title.trim() && amount > 0 && chosen.length > 0
  const disabled = people.length === 0

  const toggle = (id) =>
    setForm((f) => ({
      ...f,
      participantIds: f.participantIds.includes(id)
        ? f.participantIds.filter((x) => x !== id)
        : [...f.participantIds, id],
    }))

  function submit(e) {
    e.preventDefault()
    if (!canSubmit) return
    onSubmit({ title: form.title.trim(), amount, payerId: form.payerId, participantIds: chosen })
    setForm({ ...EMPTY, participantIds: allIds })
  }

  const allChosen = chosen.length === people.length && people.length > 0

  return (
    <Card
      icon={editing ? Save : PlusCircle}
      title={editing ? 'Sửa khoản chi' : 'Thêm khoản chi'}
      subtitle={disabled ? 'Thêm thành viên trước đã' : 'Tiền chia đều cho những người được chọn'}
      className="no-print"
      right={
        editing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
          >
            <X size={14} />
            Huỷ
          </button>
        )
      }
    >
      <form onSubmit={submit} className={disabled ? 'pointer-events-none select-none opacity-40' : ''}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="exp-title">Tên mục chi</Label>
            <Input
              id="exp-title"
              icon={Tag}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ăn tối, xăng xe, khách sạn…"
              maxLength={200}
            />
          </div>

          <div>
            <Label htmlFor="exp-amount" hint="1200k · 1,2tr">
              Tổng số tiền
            </Label>
            <Input
              id="exp-amount"
              icon={CircleDollarSign}
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0"
              className="font-semibold tabular-nums"
            />
            <div className="mt-1.5 h-4">
              <AnimatePresence mode="wait">
                {amount > 0 && (
                  <motion.p
                    key={amount}
                    initial={{ opacity: 0, y: -3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="text-xs font-semibold tabular-nums text-emerald-300"
                  >
                    {formatVND(amount)}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div>
            <Label htmlFor="exp-payer">Ai ứng tiền?</Label>
            <Select
              id="exp-payer"
              value={form.payerId}
              onChange={(e) => setForm({ ...form, payerId: e.target.value })}
            >
              <option value="" className="bg-ink-900">
                — Chưa xác định —
              </option>
              {people.map((p) => (
                <option key={p.id} value={p.id} className="bg-ink-900">
                  {p.name}
                </option>
              ))}
            </Select>
            <p className="mt-1.5 h-4 text-[0.7rem] text-slate-500">Bỏ trống nếu không cần tính công nợ.</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Label>
              Chia cho ai
              <span className="ml-1.5 font-mono text-slate-500">
                {chosen.length}/{people.length}
              </span>
            </Label>
            <button
              type="button"
              onClick={() => setForm({ ...form, participantIds: allChosen ? [] : allIds })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[0.7rem] font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
            >
              {allChosen ? <Square size={13} /> : <CheckCheck size={13} />}
              {allChosen ? 'Bỏ chọn hết' : 'Chọn tất cả'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {people.map((p, i) => {
              const active = form.participantIds.includes(p.id)
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={active}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 600, damping: 30 }}
                  className={`flex min-h-11 items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors duration-150 ${
                    active
                      ? 'border-emerald-400/40 bg-emerald-400/[0.08] text-white'
                      : 'border-white/[0.07] bg-white/[0.015] text-slate-400 hover:border-white/[0.14] hover:bg-white/[0.05]'
                  }`}
                >
                  <Avatar name={p.name} index={i} size="sm" muted={!active} />
                  <span className="truncate text-sm font-medium">{p.name}</span>
                </motion.button>
              )
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Wallet size={15} className="shrink-0 text-slate-500" />
            {share > 0 ? (
              <span>
                Mỗi người{' '}
                <span className="font-bold tabular-nums text-white">{formatVND(share)}</span>
              </span>
            ) : (
              <span className="text-slate-500">Nhập tiền và chọn người để xem mức chia</span>
            )}
          </div>
          <Button type="submit" icon={editing ? Save : PlusCircle} disabled={!canSubmit} className="w-full sm:w-auto">
            {editing ? 'Lưu thay đổi' : 'Thêm khoản chi'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
