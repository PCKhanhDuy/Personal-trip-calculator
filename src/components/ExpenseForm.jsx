import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCheck, CircleDollarSign, PlusCircle, Save, Square, Tag, X } from 'lucide-react'
import { Avatar, Button, Card, Input, Label, Option, Select } from './ui.jsx'
import { formatVND, parseAmount } from '../lib/money.js'

const EMPTY = { title: '', amount: '', payerId: '', participantIds: [], splitMode: 'even', shares: {} }

export default function ExpenseForm({ people, editing, onSubmit, onCancelEdit }) {
  const [form, setForm] = useState(EMPTY)
  const allIds = useMemo(() => people.map((p) => p.id), [people])

  // Bấm "Sửa" thì nạp khoản đó vào form; bỏ thì quay về mặc định (chọn tất cả)
  useEffect(() => {
    setForm(
      editing
        ? {
            title: editing.title,
            amount: String(editing.amount),
            payerId: editing.payerId || '',
            participantIds: editing.participantIds,
            splitMode: editing.splitMode || 'even',
            shares: Object.fromEntries(
              Object.entries(editing.shares || {}).map(([id, v]) => [id, String(v)])
            ),
          }
        : { ...EMPTY, participantIds: allIds }
    )
  }, [editing, allIds])

  const custom = form.splitMode === 'custom'
  const chosen = form.participantIds.filter((id) => allIds.includes(id))

  const evenAmount = useMemo(() => parseAmount(form.amount), [form.amount])
  const shareValues = useMemo(
    () => Object.fromEntries(chosen.map((id) => [id, parseAmount(form.shares[id])])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form.shares, form.participantIds, allIds]
  )
  const customTotal = chosen.reduce((sum, id) => sum + shareValues[id], 0)

  const total = custom ? customTotal : evenAmount
  const perPerson = !custom && chosen.length ? evenAmount / chosen.length : 0
  const canSubmit = form.title.trim() && total > 0 && chosen.length > 0
  const disabled = people.length === 0

  const toggle = (id) =>
    setForm((f) => ({
      ...f,
      participantIds: f.participantIds.includes(id)
        ? f.participantIds.filter((x) => x !== id)
        : [...f.participantIds, id],
    }))

  /** Đổi kiểu chia: sang chia riêng thì rải sẵn mức đều để chỉ phải sửa vài ô. */
  function switchMode(mode) {
    setForm((f) => {
      if (mode !== 'custom') return { ...f, splitMode: 'even' }
      const seed = parseAmount(f.amount)
      const each = f.participantIds.length ? Math.round(seed / f.participantIds.length) : 0
      return {
        ...f,
        splitMode: 'custom',
        shares: Object.fromEntries(
          f.participantIds.map((id) => [id, f.shares[id] ?? (each ? String(each) : '')])
        ),
      }
    })
  }

  function submit(e) {
    e.preventDefault()
    if (!canSubmit) return
    onSubmit({
      title: form.title.trim(),
      amount: total,
      payerId: form.payerId,
      participantIds: chosen,
      splitMode: form.splitMode,
      shares: custom ? Object.fromEntries(chosen.map((id) => [id, shareValues[id]])) : null,
    })
    setForm({ ...EMPTY, participantIds: allIds })
  }

  const allChosen = chosen.length === people.length && people.length > 0

  return (
    <Card
      icon={editing ? Save : PlusCircle}
      title={editing ? 'Sửa khoản chi' : 'Thêm khoản chi'}
      subtitle={disabled ? 'Thêm người trước đã' : 'Tick ai cùng chịu là xong'}
      className="no-print"
      right={
        editing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[0.8rem] font-semibold text-fg-muted transition hover:bg-raised hover:text-fg"
          >
            <X size={15} />
            Bỏ
          </button>
        )
      }
    >
      <form onSubmit={submit} className={disabled ? 'pointer-events-none select-none opacity-40' : ''}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="exp-title">Chi gì</Label>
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
            <Label htmlFor="exp-amount" hint={custom ? 'tự cộng' : 'gõ 1200k hoặc 1,2tr'}>
              Hết bao nhiêu
            </Label>
            {custom ? (
              <div className="flex min-h-11 items-center rounded-xl border border-dashed border-line bg-raised px-3.5 text-[0.95rem] font-bold tabular-nums text-fg">
                {formatVND(customTotal)}
              </div>
            ) : (
              <Input
                id="exp-amount"
                icon={CircleDollarSign}
                inputMode="decimal"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
                className="font-bold tabular-nums"
              />
            )}
            <div className="mt-1.5 h-4">
              <AnimatePresence mode="wait">
                {!custom && evenAmount > 0 && (
                  <motion.p
                    key={evenAmount}
                    initial={{ opacity: 0, y: -3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="text-[0.78rem] font-bold tabular-nums text-pos"
                  >
                    {formatVND(evenAmount)}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div>
            <Label htmlFor="exp-payer">Ai trả</Label>
            <Select
              id="exp-payer"
              value={form.payerId}
              onChange={(e) => setForm({ ...form, payerId: e.target.value })}
            >
              <Option value="">Chưa biết</Option>
              {people.map((p) => (
                <Option key={p.id} value={p.id}>
                  {p.name}
                </Option>
              ))}
            </Select>
            <p className="mt-1.5 h-4 text-[0.75rem] text-fg-subtle">Bỏ trống thì không tính nợ.</p>
          </div>
        </div>

        {/* ------------------------- kiểu chia ------------------------- */}
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Label>
              Chia cho ai
              <span className="ml-1.5 font-mono text-fg-subtle">
                {chosen.length}/{people.length}
              </span>
            </Label>
            <button
              type="button"
              onClick={() => setForm({ ...form, participantIds: allChosen ? [] : allIds })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 py-1.5 text-[0.75rem] font-bold text-fg-muted transition hover:text-fg"
            >
              {allChosen ? <Square size={13} /> : <CheckCheck size={13} />}
              {allChosen ? 'Bỏ hết' : 'Chọn hết'}
            </button>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-line bg-raised p-1">
            {[
              { key: 'even', label: 'Chia đều' },
              { key: 'custom', label: 'Mỗi người một mức' },
            ].map((mode) => (
              <button
                key={mode.key}
                type="button"
                onClick={() => switchMode(mode.key)}
                className={`relative min-h-9 rounded-lg px-2 text-[0.82rem] font-bold transition-colors ${
                  form.splitMode === mode.key ? 'text-brand-ink' : 'text-fg-muted hover:text-fg'
                }`}
              >
                {form.splitMode === mode.key && (
                  <motion.span
                    layoutId="split-mode-pill"
                    className="absolute inset-0 rounded-lg bg-brand"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">{mode.label}</span>
              </button>
            ))}
          </div>

          {custom ? (
            <div className="space-y-1.5">
              {people.map((p, i) => {
                const active = form.participantIds.includes(p.id)
                const value = shareValues[p.id] || 0
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-2 rounded-xl border px-2 py-2 transition-colors sm:gap-3 sm:px-2.5 ${
                      active ? 'border-line bg-raised' : 'border-line-soft opacity-60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(p.id)}
                      aria-pressed={active}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      title={active ? `Bỏ ${p.name} ra` : `Thêm ${p.name} vào`}
                    >
                      <Avatar name={p.name} index={i} size="sm" muted={!active} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.88rem] font-bold text-fg">{p.name}</span>
                        {active && value > 0 && (
                          <span className="block text-[0.7rem] tabular-nums text-fg-subtle">
                            {formatVND(value)}
                          </span>
                        )}
                      </span>
                    </button>

                    {/* Khung cố định: ô nhập bên trong vẫn w-full nên không bành ra ép mất cột tên */}
                    <div className="w-24 shrink-0 sm:w-28">
                      <Input
                        inputMode="decimal"
                        value={form.shares[p.id] ?? ''}
                        onFocus={() => !active && toggle(p.id)}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, shares: { ...f.shares, [p.id]: e.target.value } }))
                        }
                        placeholder="0"
                        aria-label={`Tiền của ${p.name}`}
                        className="min-h-10 py-1.5 text-right font-bold tabular-nums"
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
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
                        ? 'border-brand bg-brand-soft text-fg'
                        : 'border-line-soft text-fg-subtle hover:border-line hover:text-fg-muted'
                    }`}
                  >
                    <Avatar name={p.name} index={i} size="sm" muted={!active} />
                    <span className="truncate text-[0.88rem] font-semibold">{p.name}</span>
                  </motion.button>
                )
              })}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.85rem] text-fg-muted">
            {custom ? (
              chosen.length ? (
                <>
                  Tổng <span className="font-bold tabular-nums text-fg">{formatVND(customTotal)}</span> cho{' '}
                  {chosen.length} người
                </>
              ) : (
                'Chọn người và nhập mức của từng người'
              )
            ) : perPerson > 0 ? (
              <>
                Mỗi người <span className="font-bold tabular-nums text-fg">{formatVND(perPerson)}</span>
              </>
            ) : (
              'Nhập tiền và chọn người'
            )}
          </p>
          <Button type="submit" icon={editing ? Save : PlusCircle} disabled={!canSubmit} className="w-full sm:w-auto">
            {editing ? 'Lưu' : 'Thêm'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
