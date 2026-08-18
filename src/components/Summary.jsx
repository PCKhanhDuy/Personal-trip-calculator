import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  ChartPie,
  Check,
  Copy,
  HandCoins,
  Info,
  PartyPopper,
  Printer,
} from 'lucide-react'
import { Avatar, Card, Empty, Select, Stat } from './ui.jsx'
import { formatVND } from '../lib/money.js'
import { summaryText } from '../lib/calc.js'

export default function Summary({ tripName, rows, totals, transfers, unit, onUnitChange }) {
  const [copied, setCopied] = useState(false)
  const maxOwed = Math.max(1, ...rows.map((r) => r.owed))

  async function copy() {
    const text = summaryText({ tripName, rows, totals, transfers, fmt: formatVND })
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      window.prompt('Copy bảng tổng kết:', text)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="space-y-4">
      <Card icon={ChartPie} title="Tổng kết" subtitle="Ai chịu bao nhiêu, ai đã ứng bao nhiêu">
        <div className="grid grid-cols-2 gap-2.5">
          <Stat label="Tổng chi" value={formatVND(totals.totalSpent)} hint={`${totals.expenseCount} khoản`} />
          <Stat label="Trung bình" value={formatVND(totals.average)} hint={`${rows.length} người`} />
        </div>

        {totals.unassigned > 0 && (
          <div className="mt-3 flex gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-3 py-2.5">
            <Info size={15} className="mt-0.5 shrink-0 text-amber-300" />
            <p className="text-xs leading-relaxed text-amber-200/90">
              Có <span className="font-semibold tabular-nums">{formatVND(totals.unassigned)}</span> chưa gán
              người ứng nên không tính vào công nợ.
            </p>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {rows.length === 0 ? (
            <Empty icon={ChartPie} title="Chưa có gì để tổng kết">
              Thêm thành viên và vài khoản chi, bảng tổng kết sẽ hiện ở đây.
            </Empty>
          ) : (
            <AnimatePresence initial={false}>
              {rows.map((r, i) => {
                const settled = Math.abs(r.balance) < 0.5
                return (
                  <motion.div
                    key={r.person.id}
                    layout
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="print-plain rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={r.person.name} index={i} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-white">{r.person.name}</div>
                        <div className="text-[0.7rem] tabular-nums text-slate-500">
                          chịu {formatVND(r.owed)} · ứng {formatVND(r.paid)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        {settled ? (
                          <span className="text-[0.7rem] font-semibold text-slate-500">đã đủ</span>
                        ) : (
                          <>
                            <div
                              className={`text-sm font-bold tabular-nums tracking-tight ${
                                r.balance > 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {r.balance > 0 ? '+' : '−'}
                              {formatVND(Math.abs(r.balance))}
                            </div>
                            <div className="text-[0.65rem] text-slate-500">
                              {r.balance > 0 ? 'được nhận lại' : 'còn phải trả'}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.round((r.owed / maxOwed) * 100)}%` }}
                        transition={{ type: 'spring', stiffness: 160, damping: 26 }}
                      />
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          )}
        </div>
      </Card>

      <Card
        icon={HandCoins}
        title="Cần chuyển cho nhau"
        subtitle="Số lượt chuyển ít nhất để hoà tiền"
        right={
          <Select
            value={unit}
            onChange={(e) => onUnitChange(Number(e.target.value))}
            aria-label="Mức làm tròn"
            className="no-print min-h-9 w-auto py-1.5 pl-3 text-xs"
          >
            <option value={1} className="bg-ink-900">
              Chính xác
            </option>
            <option value={1000} className="bg-ink-900">
              Tròn 1.000đ
            </option>
            <option value={10000} className="bg-ink-900">
              Tròn 10.000đ
            </option>
          </Select>
        }
      >
        {transfers.length === 0 ? (
          <Empty icon={PartyPopper} title="Không ai nợ ai">
            Mọi người đang hoà tiền. Thêm khoản chi có người ứng để xem gợi ý chuyển khoản.
          </Empty>
        ) : (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {transfers.map((t) => (
                <motion.li
                  key={`${t.from.id}-${t.to.id}`}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="print-plain flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-rose-200">
                    {t.from.name}
                  </span>
                  <ArrowRight size={14} className="shrink-0 text-slate-600" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-emerald-200">
                    {t.to.name}
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums tracking-tight text-white">
                    {formatVND(t.amount)}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        <div className="no-print mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={copy}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
              copied
                ? 'bg-emerald-400/15 text-emerald-300'
                : 'bg-white/[0.06] text-slate-200 hover:bg-white/[0.1]'
            }`}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Đã copy' : 'Copy tổng kết'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-sm font-semibold text-slate-200 transition hover:bg-white/[0.1]"
          >
            <Printer size={15} />
            In / PDF
          </button>
        </div>
      </Card>
    </div>
  )
}
