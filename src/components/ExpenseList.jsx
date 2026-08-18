import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Pencil, Receipt, Trash2, Users } from 'lucide-react'
import { Card, Empty, listItemMotion } from './ui.jsx'
import { formatVND } from '../lib/money.js'
import { shareOf } from '../lib/calc.js'

export default function ExpenseList({ expenses, people, total, onEdit, onRemove }) {
  const [openId, setOpenId] = useState(null)
  const nameOf = (id) => people.find((p) => p.id === id)?.name

  return (
    <Card
      icon={Receipt}
      title="Đã chi"
      subtitle={expenses.length ? `${expenses.length} khoản` : 'Chưa có khoản nào'}
      right={
        <div className="text-right">
          <div className="text-[0.72rem] font-semibold text-fg-subtle">Tổng</div>
          <div className="text-[0.95rem] font-extrabold tabular-nums tracking-tight text-pos">
            {formatVND(total)}
          </div>
        </div>
      }
    >
      {expenses.length === 0 ? (
        <Empty icon={Receipt} title="Chưa chi gì">
          Thêm khoản đầu tiên ở khung phía trên.
        </Empty>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {expenses.map((e) => {
              const members = e.participantIds.filter((id) => nameOf(id))
              const open = openId === e.id
              const payer = nameOf(e.payerId)
              const custom = e.splitMode === 'custom'

              return (
                <motion.li
                  key={e.id}
                  layout
                  {...listItemMotion}
                  className="overflow-hidden rounded-xl border border-line-soft bg-raised transition-colors hover:border-line"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : e.id)}
                    aria-expanded={open}
                    className="flex w-full items-start gap-3 px-3.5 py-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[0.92rem] font-bold text-fg">{e.title}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[0.75rem]">
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-bold ${
                            payer ? 'bg-info/15 text-info' : 'bg-surface text-fg-subtle'
                          }`}
                        >
                          {payer ? `${payer} trả` : 'chưa rõ ai trả'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-fg-subtle">
                          <Users size={12} />
                          {members.length}
                        </span>
                        <span className="text-fg-subtle">·</span>
                        <span className="font-semibold tabular-nums text-fg-muted">
                          {custom
                            ? 'mỗi người một mức'
                            : `${formatVND(shareOf(e, members[0]))}/người`}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[0.95rem] font-extrabold tabular-nums tracking-tight text-fg">
                        {formatVND(e.amount)}
                      </span>
                      <motion.span
                        animate={{ rotate: open ? 180 : 0 }}
                        transition={{ duration: 0.18 }}
                        className="text-fg-subtle"
                      >
                        <ChevronDown size={17} />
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
                        className="overflow-hidden border-t border-line-soft bg-surface"
                      >
                        <div className="px-3.5 py-3">
                          <ul className="space-y-1">
                            {members.map((id) => (
                              <li
                                key={id}
                                className="flex items-center justify-between gap-3 text-[0.82rem]"
                              >
                                <span className="truncate text-fg-muted">{nameOf(id)}</span>
                                <span className="shrink-0 font-bold tabular-nums text-fg">
                                  {formatVND(shareOf(e, id))}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="no-print mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => onEdit(e)}
                              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-raised text-[0.8rem] font-bold text-fg transition hover:border-fg-subtle"
                            >
                              <Pencil size={14} />
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(e)}
                              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-neg/25 bg-neg/12 text-[0.8rem] font-bold text-neg transition hover:bg-neg/20"
                            >
                              <Trash2 size={14} />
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
