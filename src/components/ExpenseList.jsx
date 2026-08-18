import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Pencil, Receipt, Trash2, Users } from 'lucide-react'
import { Card, Empty, listItemMotion } from './ui.jsx'
import { formatVND } from '../lib/money.js'

export default function ExpenseList({ expenses, people, total, onEdit, onRemove }) {
  const [openId, setOpenId] = useState(null)
  const nameOf = (id) => people.find((p) => p.id === id)?.name

  return (
    <Card
      icon={Receipt}
      title="Danh sách chi tiêu"
      subtitle={expenses.length ? `${expenses.length} khoản` : 'Chưa có khoản nào'}
      right={
        <div className="text-right">
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-slate-500">Tổng</div>
          <div className="text-base font-bold tabular-nums tracking-tight text-emerald-300">
            {formatVND(total)}
          </div>
        </div>
      }
    >
      {expenses.length === 0 ? (
        <Empty icon={Receipt} title="Chưa có khoản chi">
          Mỗi lần cả nhóm tiêu tiền, thêm một khoản ở phía trên — tiền sẽ tự chia đều cho những người
          cùng tham gia.
        </Empty>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {expenses.map((e) => {
              const members = e.participantIds.map(nameOf).filter(Boolean)
              const share = members.length ? e.amount / members.length : 0
              const open = openId === e.id
              const payer = nameOf(e.payerId)

              return (
                <motion.li
                  key={e.id}
                  layout
                  {...listItemMotion}
                  className="print-plain overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.025] transition-colors hover:border-white/[0.12]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : e.id)}
                    aria-expanded={open}
                    className="flex w-full items-start gap-3 px-3.5 py-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{e.title}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[0.7rem]">
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-semibold ${
                            payer ? 'bg-sky-400/10 text-sky-300' : 'bg-white/[0.05] text-slate-500'
                          }`}
                        >
                          {payer ? `${payer} ứng` : 'chưa có người ứng'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Users size={11} />
                          {members.length}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="tabular-nums text-slate-400">{formatVND(share)}/người</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-bold tabular-nums tracking-tight text-white">
                        {formatVND(e.amount)}
                      </span>
                      <motion.span
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: 0.18 }}
                        className="text-slate-500"
                      >
                        <ChevronDown size={16} />
                      </motion.span>
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                        className="overflow-hidden border-t border-white/[0.06] bg-black/15"
                      >
                        <div className="px-3.5 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {members.map((m) => (
                              <span
                                key={m}
                                className="rounded-lg bg-white/[0.05] px-2 py-1 text-[0.7rem] text-slate-300"
                              >
                                {m} <span className="tabular-nums text-slate-500">{formatVND(share)}</span>
                              </span>
                            ))}
                          </div>

                          <div className="no-print mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => onEdit(e)}
                              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] text-xs font-semibold text-slate-200 transition hover:bg-white/[0.1]"
                            >
                              <Pencil size={13} />
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(e)}
                              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-500/10 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
                            >
                              <Trash2 size={13} />
                              Xoá
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  )
}
