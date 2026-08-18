import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChartPie,
  CloudOff,
  Loader2,
  Lock,
  Moon,
  Receipt,
  RefreshCw,
  Sun,
  Users,
  Wallet,
} from 'lucide-react'
import PeoplePanel from './components/PeoplePanel.jsx'
import ExpenseForm from './components/ExpenseForm.jsx'
import ExpenseList from './components/ExpenseList.jsx'
import Summary from './components/Summary.jsx'
import TripSwitcher from './components/TripSwitcher.jsx'
import PasswordDialog from './components/PasswordDialog.jsx'
import { useConfirm } from './components/Confirm.jsx'
import { useTrip } from './hooks/useTrip.js'
import { usePassword } from './hooks/usePassword.js'
import { useTheme } from './hooks/useTheme.js'
import { computeBalances, settle } from './lib/calc.js'
import { formatShort } from './lib/money.js'

const TABS = [
  { key: 'people', label: 'Người', icon: Users },
  { key: 'expenses', label: 'Chi tiêu', icon: Receipt },
  { key: 'summary', label: 'Tổng kết', icon: ChartPie },
]

export default function App() {
  const trip = useTrip()
  const pw = usePassword()
  const [theme, toggleTheme] = useTheme()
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

  /* ------- tên chuyến: gõ xong chờ 600ms rồi mới lưu, khỏi gọi máy chủ liên tục ------- */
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

  /* ------------------------- thao tác cần mật khẩu ------------------------- */

  /** Mật khẩu hết hiệu lực (đổi ở máy chủ) thì quên đi và hỏi lại từ đầu. */
  const runLocked = (action) =>
    action.catch((err) => {
      if (err.status === 401 || err.status === 403) pw.forget()
    })

  async function removePerson(person) {
    const joined = usageCount[person.id] || 0
    const paid = expenses.filter((e) => e.payerId === person.id).length
    const ok = await confirm({
      title: `Xoá ${person.name}?`,
      message:
        joined || paid
          ? `Đang có trong ${joined} khoản chi${paid ? `, trả tiền ${paid} khoản` : ''}. Xoá xong tiền sẽ tính lại.`
          : 'Chưa tham gia khoản chi nào.',
      confirmText: 'Xoá',
      tone: 'danger',
    })
    if (ok && (await pw.unlock())) runLocked(trip.removePerson(person.id))
  }

  async function removeExpense(expense) {
    const ok = await confirm({
      title: 'Xoá khoản này?',
      message: expense.title,
      confirmText: 'Xoá',
      tone: 'danger',
    })
    if (!ok || !(await pw.unlock())) return
    if (editing?.id === expense.id) setEditing(null)
    runLocked(trip.removeExpense(expense.id))
  }

  async function removeTrip(target) {
    const ok = await confirm({
      title: `Xoá chuyến "${target.name}"?`,
      message: 'Mất hết người và chi tiêu của chuyến này, không lấy lại được.',
      confirmText: 'Xoá chuyến',
      tone: 'danger',
    })
    if (ok && (await pw.unlock())) runLocked(trip.deleteTrip(target.id))
  }

  async function startEdit(expense) {
    if (!(await pw.unlock())) return
    setEditing(expense)
    setTab('expenses')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function saveExpense(data) {
    runLocked(editing ? trip.updateExpense(editing.id, data) : trip.addExpense(data))
    setEditing(null)
  }

  const badge = { people: people.length, expenses: expenses.length, summary: transfers.length }

  /* -------------------------------- màn hình -------------------------------- */

  if (!trip.trip) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        {trip.status === 'offline' ? (
          <>
            <CloudOff size={30} className="text-neg" />
            <p className="text-[0.95rem] font-bold text-fg">Không kết nối được máy chủ</p>
            <p className="max-w-sm text-[0.82rem] leading-relaxed text-fg-muted">{trip.error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-raised px-4 text-[0.85rem] font-bold text-fg hover:border-fg-subtle"
            >
              <RefreshCw size={16} />
              Thử lại
            </button>
          </>
        ) : (
          <>
            <Loader2 size={26} className="animate-spin text-brand" />
            <p className="text-[0.85rem] text-fg-muted">Đang tải…</p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-dvh">
      {/* ------------------------------- Header ------------------------------- */}
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[88rem] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-ink">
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
              className="w-full truncate rounded-lg bg-transparent px-1.5 py-0.5 text-[0.98rem] font-extrabold tracking-tight text-fg outline-none transition hover:bg-raised focus:bg-raised sm:text-lg"
            />
            <p className="truncate px-1.5 text-[0.72rem] text-fg-muted sm:text-[0.78rem]">
              {people.length} người · {expenses.length} khoản ·{' '}
              <span className="font-bold text-pos">{formatShort(totals.totalSpent)}</span>
              <SyncBadge status={trip.status} />
              {pw.enabled && pw.unlocked && (
                <span className="ml-2 inline-flex items-center gap-1 align-middle text-fg-subtle">
                  <Lock size={11} />
                  đã mở khoá
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển nền sáng' : 'Chuyển nền tối'}
            title={theme === 'dark' ? 'Nền sáng' : 'Nền tối'}
            className="no-print flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-fg-muted transition hover:border-fg-subtle hover:text-fg"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <TripSwitcher
            trips={trip.trips}
            currentId={trip.tripId}
            onSelect={(id) => {
              setEditing(null)
              trip.selectTrip(id)
            }}
            onCreate={() => trip.createTrip('Chuyến mới').catch(() => {})}
            onDelete={removeTrip}
          />
        </div>
      </header>

      {/* ------------------------------ Nội dung ------------------------------ */}
      <main className="mx-auto max-w-[88rem] px-3 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-12">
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

        <p className="no-print mt-8 hidden text-center text-[0.78rem] text-fg-subtle lg:block">
          Cả nhóm xem chung một bảng.
        </p>
      </main>

      {/* --------------------------- Tab bar (mobile) -------------------------- */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[0.7rem] font-bold transition-colors ${
                  active ? 'text-brand' : 'text-fg-subtle'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tab-underline"
                    className="absolute inset-x-7 top-0 h-0.5 rounded-full bg-brand"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">
                  <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                  {badge[key] > 0 && (
                    <span
                      className={`absolute -right-2.5 -top-1.5 min-w-4 rounded-full px-1 text-[0.62rem] font-extrabold leading-4 ${
                        active ? 'bg-brand text-brand-ink' : 'bg-raised text-fg-muted'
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
            className="no-print fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-sm items-center gap-2.5 rounded-xl border border-neg/30 bg-neg/12 px-3.5 py-2.5 backdrop-blur-xl lg:bottom-6"
          >
            <CloudOff size={17} className="shrink-0 text-neg" />
            <p className="flex-1 text-[0.8rem] font-semibold leading-snug text-fg">{trip.error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {confirmDialog}
      <PasswordDialog
        open={pw.asking}
        error={pw.error}
        checking={pw.checking}
        onSubmit={pw.submit}
        onCancel={pw.cancel}
      />
    </div>
  )
}

/** Cột nội dung: mobile chỉ hiện tab đang chọn, từ lg trở lên hiện cả ba. */
function Pane({ show, className = '', children }) {
  return <div className={`${show ? '' : 'hidden'} lg:block ${className}`}>{children}</div>
}

function SyncBadge({ status }) {
  if (status === 'saving' || status === 'loading') {
    return (
      <span className="ml-2 inline-flex items-center gap-1 align-middle text-fg-subtle">
        <Loader2 size={11} className="animate-spin" />
        đang lưu
      </span>
    )
  }
  if (status === 'offline') {
    return (
      <span className="ml-2 inline-flex items-center gap-1 align-middle font-semibold text-neg">
        <CloudOff size={11} />
        mất kết nối
      </span>
    )
  }
  return null
}
