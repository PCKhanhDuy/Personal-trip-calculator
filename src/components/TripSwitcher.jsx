import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronsUpDown, Plus, Trash2 } from 'lucide-react'
import { formatShort } from '../lib/money.js'

/** Menu đổi chuyến đi ở thanh trên cùng. */
export default function TripSwitcher({ trips, currentId, onSelect, onCreate, onDelete }) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  const current = trips.find((t) => t.id === currentId)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={boxRef} className="no-print relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"
      >
        <span className="max-w-[8rem] truncate sm:max-w-[12rem]">{current?.name || 'Chuyến đi'}</span>
        <ChevronsUpDown size={15} className="shrink-0 text-slate-500" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 500, damping: 34 }}
            className="card-sheen absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 backdrop-blur-xl"
          >
            <div className="max-h-72 overflow-y-auto p-1.5">
              {trips.map((t) => {
                const active = t.id === currentId
                return (
                  <div
                    key={t.id}
                    className={`group flex items-center gap-2 rounded-xl px-2 py-2 transition ${
                      active ? 'bg-emerald-400/10' : 'hover:bg-white/[0.05]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(t.id)
                        setOpen(false)
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <Check
                        size={15}
                        className={`shrink-0 ${active ? 'text-emerald-300' : 'text-transparent'}`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">{t.name}</span>
                        <span className="block truncate text-[0.7rem] text-slate-500">
                          {t.peopleCount} người · {t.expenseCount} khoản · {formatShort(t.total)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      title="Xoá chuyến này"
                      onClick={() => onDelete(t)}
                      className="shrink-0 rounded-lg p-1.5 text-slate-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-300 focus:opacity-100 group-hover:opacity-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                onCreate()
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 border-t border-white/[0.07] px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/10"
            >
              <Plus size={15} strokeWidth={2.5} />
              Tạo chuyến đi mới
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
