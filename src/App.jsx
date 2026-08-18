import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChartPie,
  CloudOff,
  Loader2,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import PeoplePanel from './components/PeoplePanel.jsx'
import ExpenseForm from './components/ExpenseForm.jsx'
import ExpenseList from './components/ExpenseList.jsx'
import Summary from './components/Summary.jsx'
import TripSwitcher from './components/TripSwitcher.jsx'
import { useConfirm } from './components/Confirm.jsx'
import { useTrip } from './hooks/useTrip.js'
import { computeBalances, settle } from './lib/calc.js'
import { formatShort } from './lib/money.js'

const TABS = [
  { key: 'people', label: 'Thành viên', icon: Users },
  { key: 'expenses', label: 'Chi tiêu', icon: Receipt },
  { key: 'summary', label: 'Tổng kết', icon: ChartPie },
]

export default function App() {
  const trip = useTrip()
  const [confirm, confirmDialog] = useConfirm()
  const [editing, setEditing] = useState(null)
  const [tab, setTab] = useState('expenses')

  const people = trip.trip?.people || []
  const expenses = trip.trip?.expenses || []

  const { rows, totals } = useMemo(() => computeBalances(expenses, people), [expenses, people])
  const transfers = useMemo(() => settle(rows, trip.trip?.roundUnit ?? 1000), [rows, trip.trip?.roundUnit])

  const usageCount = useMemo(() => {
    const map = {}
    for (const e of expenses) for (const id of e.participantIds) map[id] = (map[id] || 0) + 1
    return map
  }, [expenses])

  /* ------- tên chuyến: gõ tới đâu lưu tới đó, chờ 600ms cho hết một nhịp gõ ------- */
  const [nameDraft, setNameDraft] = useState('')
  const nameFocused = useRef(false)
  const saveTimer = useRef(null)

  useEffect(() => {
    if (!nameFocused.current) setNameDraft(trip.trip?.name || '')
  }, [trip.trip?.name])

  function onNameChange(value) {
    setNameDraft(value)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      if (value.trim() && value.trim() !== trip.trip?.name) trip.renameTrip(value.trim()).catch(() => {})
    }, 600)
  }

  /* --------------------------------- thao tác -------------------------------- */

  async function removePerson(person) {
    const joined = usageCount[person.id] || 0
    const advanced = expenses.filter((e) => e.payerId === person.id).length
    const ok = await confirm({
      title: `Xoá ${person.name}?`,
      message: joined || advanced
        ? `${person.name} đang có trong ${joined} khoản chi${advanced ? ` và ứng tiền ${advanced} khoản` : ''}.\nToàn bộ số liệu sẽ được tính lại.`
        : 'Thành viên này chưa tham gia khoản chi nào.',
      confirmText: 'Xoá',
      tone: 'danger',
    })
    if (ok) trip.removePerson(person.id).catch(() => {})
  }

  async function removeExpense(expense) {
    const ok = await confirm({
      title: 'Xoá khoản chi?',
      message: expense.title,
      confirmText: 'Xoá',
      tone: 'danger',
    })
    if (!ok) return
    if (editing?.id === expense.id) setEditing(null)
    trip.removeExpense(expense.id).catch(() => {})
  }

  async function removeTrip(target) {
    const ok = await confirm({
      title: `Xoá chuyến "${target.name}"?`,
      message: 'Toàn bộ thành viên và chi tiêu của chuyến này sẽ mất vĩnh viễn.',
      confirmText: 'Xoá chuyến',
      tone: 'danger',
    })
    if (ok) trip.deleteTrip(target.id).catch(() => {})
  }

  function saveExpense(data) {
    const action = editing ? trip.updateExpense(editing.id, data) : trip.addExpense(data)
    action.catch(() => {})
    setEditing(null)
  }

  function startEdit(expense) {
    setEditing(expense)
    setTab('expenses')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const badge = { people: people.length, expenses: expenses.length, summary: transfers.length }

  /* -------------------------------- màn hình -------------------------------- */

  if (!trip.trip) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        {trip.status === 'offline' ? (
          <>
            <CloudOff size={30} className="text-rose-300" />
            <p className="text-sm font-semibold text-white">Không kết nối được máy chủ</p>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">{trip.error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/[0.06] px-4 text-sm font-semibold text-slate-200 hover:bg-white/[0.1]"
            >
              <RefreshCw size={15} />
              Thử lại
            </button>
          </>
        ) : (
          <>
            <Loader2 size={26} className="animate-spin text-emerald-300" />
            <p className="text-sm text-slate-400">Đang tải dữ liệu…</p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-dvh">
      {/* ------------------------------- Header ------------------------------- */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[88rem] items-center gap-2.5 px-4 py-2.5 sm:gap-3 sm:px-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-300 to-sky-500 text-ink-950 shadow-lg shadow-emerald-500/20">
            <Wallet size={19} strokeWidth={2.4} />
          </span>

          <div className="min-w-0 flex-1">
            <input
              value={nameDraft}
              onChange={(e) => onNameChange(e.target.value)}
              onFocus={() => (nameFocused.current = true)}
              onBlur={() => {
                nameFocused.current = false
                setNameDraft(trip.trip?.name || '')
              }}
              aria-label="Tên chuyến đi"
              maxLength={200}
              className="w-full truncate rounded-lg bg-transparent px-1.5 py-0.5 text-[0.95rem] font-bold tracking-tight text-white outline-none transition hover:bg-white/[0.05] focus:bg-white/[0.06] sm:text-lg"
            />
            <p className="truncate px-1.5 text-[0.7rem] text-slate-500 sm:text-xs">
              {people.length} người · {expenses.length} khoản ·{' '}
              <span className="font-semibold text-emerald-300">{formatShort(totals.totalSpent)}</span>
              <SyncBadge status={trip.status} />
            </p>
          </div>

          <TripSwitcher
            trips={trip.trips}
            currentId={trip.tripId}
            onSelect={(id) => {
              setEditing(null)
              trip.selectTrip(id)
            }}
            onCreate={() => trip.createTrip('Chuyến đi mới').catch(() => {})}
            onDelete={removeTrip}
          />
        </div>
      </header>

      {/* ------------------------------ Nội dung ------------------------------ */}
      <main className="mx-auto max-w-[88rem] px-4 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-12">
        <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-5">
          <Pane show={tab === 'people'} className="lg:col-span-3">
            <div className="lg:sticky lg:top-[4.75rem]">
              <PeoplePanel
                people={people}
                usageCount={usageCount}
                onAdd={(name) => trip.addPerson(name).catch(() => {})}
                onRename={(id, name) => trip.renamePerson(id, name).catch(() => {})}
                onRemove={removePerson}
              />
            </div>
          </Pane>

          <Pane show={tab === 'expenses'} className="space-y-4 lg:col-span-5">
            <ExpenseForm
              people={people}
              editing={editing}
              onSubmit={saveExpense}
              onCancelEdit={() => setEditing(null)}
            />
            <ExpenseList
              expenses={expenses}
              people={people}
              total={totals.totalSpent}
              onEdit={startEdit}
              onRemove={removeExpense}
            />
          </Pane>

          <Pane show={tab === 'summary'} className="lg:col-span-4">
            <div className="lg:sticky lg:top-[4.75rem]">
              <Summary
                tripName={trip.trip.name}
                rows={rows}
                totals={totals}
                transfers={transfers}
                unit={trip.trip.roundUnit ?? 1000}
                onUnitChange={(u) => trip.setRoundUnit(u).catch(() => {})}
              />
            </div>
          </Pane>
        </div>

        <p className="no-print mt-8 hidden items-center justify-center gap-1.5 text-xs text-slate-600 lg:flex">
          <ShieldCheck size={13} />
          Dữ liệu lưu trên máy chủ nội bộ — mọi người trong nhóm cùng thấy một bảng.
        </p>
      </main>

      {/* --------------------------- Tab bar (mobile) -------------------------- */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-ink-950/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[0.68rem] font-semibold transition-colors ${
                  active ? 'text-emerald-300' : 'text-slate-500'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tab-underline"
                    className="absolute inset-x-7 top-0 h-0.5 rounded-full bg-emerald-400"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">
                  <Icon size={19} strokeWidth={active ? 2.4 : 2} />
                  {badge[key] > 0 && (
                    <span
                      className={`absolute -right-2.5 -top-1.5 min-w-4 rounded-full px-1 text-[0.6rem] font-bold leading-4 ${
                        active ? 'bg-emerald-400 text-ink-950' : 'bg-white/[0.12] text-slate-300'
                      }`}
                    >
                      {badge[key]}
                    </span>
                  )}
                </span>
                {label}
              </button>
            )
          })}
        </div>
      </nav>

      {/* ------------------------------ Báo lỗi ------------------------------- */}
      <AnimatePresence>
        {trip.error && trip.status === 'offline' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="no-print fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-sm items-center gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/12 px-3.5 py-2.5 backdrop-blur-xl lg:bottom-6"
          >
            <CloudOff size={16} className="shrink-0 text-rose-300" />
            <p className="flex-1 text-xs leading-snug text-rose-100">{trip.error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {confirmDialog}
    </div>
  )
}

/** Cột nội dung: ở mobile chỉ hiện tab đang chọn, từ lg trở lên hiện cả ba. */
function Pane({ show, className = '', children }) {
  return <div className={`${show ? '' : 'hidden'} lg:block ${className}`}>{children}</div>
}

function SyncBadge({ status }) {
  if (status === 'saving' || status === 'loading') {
    return (
      <span className="ml-2 inline-flex items-center gap-1 align-middle text-slate-500">
        <Loader2 size={11} className="animate-spin" />
        đang lưu
      </span>
    )
  }
  if (status === 'offline') {
    return (
      <span className="ml-2 inline-flex items-center gap-1 align-middle text-rose-300">
        <CloudOff size={11} />
        mất kết nối
      </span>
    )
  }
  return null
}
