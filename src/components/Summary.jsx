import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ChartPie, Check, Copy, HandCoins, Info, Printer } from 'lucide-react'
import { Avatar, Card, Empty, Option, Select, Stat } from './ui.jsx'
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
      <Card icon={ChartPie} title="Tổng kết" subtitle="Ai chịu bao nhiêu, ai đã trả bao nhiêu">
        <div className="grid grid-cols-2 gap-2.5">
          <Stat label="Tổng chi" value={formatVND(totals.totalSpent)} hint={`${totals.expenseCount} khoản`} />
          <Stat label="Mỗi người" value={formatVND(totals.average)} hint={`${rows.length} người`} />
        </div>

        {totals.unassigned > 0 && (
          <div className="mt-3 flex gap-2 rounded-xl border border-warn/30 bg-warn/10 px-3 py-2.5">
            <Info size={16} className="mt-0.5 shrink-0 text-warn" />
            <p className="text-[0.82rem] leading-relaxed text-fg-muted">
              <span className="font-bold tabular-nums text-fg">{formatVND(totals.unassigned)}</span> chưa
              rõ ai trả nên không tính vào nợ.
            </p>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {rows.length === 0 ? (
            <Empty icon={ChartPie} title="Chưa có gì">
              Thêm người và vài khoản chi, bảng này sẽ hiện ra.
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
                    className="rounded-xl border border-line-soft bg-raised p-3"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={r.person.name} index={i} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[0.9rem] font-bold text-fg">{r.person.name}</div>
                        <div className="text-[0.75rem] tabular-nums text-fg-subtle">
                          chịu {formatVND(r.owed)} · trả {formatVND(r.paid)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        {settled ? (
                          <span className="text-[0.78rem] font-bold text-fg-subtle">xong</span>
                        ) : (
                          <>
                            <div
                              className={`text-[0.95rem] font-extrabold tabular-nums tracking-tight ${
                                r.balance > 0 ? 'text-pos' : 'text-neg'
                              }`}
                            >
                              {r.balance > 0 ? '+' : '−'}
                              {formatVND(Math.abs(r.balance))}
                            </div>
                            <div className="text-[0.7rem] text-fg-subtle">
                              {r.balance > 0 ? 'được nhận lại' : 'còn phải trả'}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface">
                      <motion.div
                        className="h-full rounded-full bg-brand"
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
        title="Trả nhau"
        subtitle="Chuyển ít lần nhất là xong"
        right={
          <Select
            value={unit}
            onChange={(e) => onUnitChange(Number(e.target.value))}
            aria-label="Làm tròn"
            className="no-print min-h-9 w-auto py-1.5 pl-3 text-[0.8rem]"
          >
            <Option value={1}>Không tròn</Option>
            <Option value={1000}>Tròn nghìn</Option>
            <Option value={10000}>Tròn chục nghìn</Option>
          </Select>
        }
      >
        {transfers.length === 0 ? (
          <Empty icon={HandCoins} title="Không ai nợ ai">
            Thêm khoản chi có người trả để xem ai cần chuyển cho ai.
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
                  className="flex items-center gap-2 rounded-xl border border-line-soft bg-raised px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-[0.88rem] font-bold text-neg">
                    {t.from.name}
                  </span>
                  <ArrowRight size={15} className="shrink-0 text-fg-subtle" />
                  <span className="min-w-0 flex-1 truncate text-[0.88rem] font-bold text-pos">
                    {t.to.name}
                  </span>
                  <span className="shrink-0 text-[0.95rem] font-extrabold tabular-nums tracking-tight text-fg">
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
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border text-[0.85rem] font-bold transition ${
              copied
                ? 'border-pos/30 bg-pos/12 text-pos'
                : 'border-line bg-raised text-fg hover:border-fg-subtle'
            }`}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Đã copy' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-raised text-[0.85rem] font-bold text-fg transition hover:border-fg-subtle"
          >
            <Printer size={16} />
            In
          </button>
        </div>
      </Card>
    </div>
  )
}
