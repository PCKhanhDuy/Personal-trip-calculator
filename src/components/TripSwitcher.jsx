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
        className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-raised px-3 text-[0.85rem] font-bold text-fg transition hover:border-fg-subtle"
      >
        <span className="max-w-[7rem] truncate sm:max-w-[12rem]">{current?.name || 'Chuyến đi'}</span>
        <ChevronsUpDown size={15} className="shrink-0 text-fg-subtle" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 500, damping: 34 }}
            className="card-shadow absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] origin-top-right overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="max-h-72 overflow-y-auto p-1.5">
              {trips.map((t) => {
                const active = t.id === currentId
                return (
                  <div
                    key={t.id}
                    className={`group flex items-center gap-2 rounded-xl px-2 py-2 transition ${
                      active ? 'bg-brand-soft' : 'hover:bg-raised'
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
                      <Check size={15} className={`shrink-0 ${active ? 'text-brand' : 'text-transparent'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.88rem] font-bold text-fg">{t.name}</span>
                        <span className="block truncate text-[0.75rem] text-fg-subtle">
                          {t.peopleCount} người · {t.expenseCount} khoản · {formatShort(t.total)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      title="Xoá chuyến này"
                      onClick={() => onDelete(t)}
                      className="shrink-0 rounded-lg p-1.5 text-fg-subtle opacity-0 transition hover:bg-neg/15 hover:text-neg focus:opacity-100 group-hover:opacity-100"
                    >
                      <Trash2 size={15} />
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
              className="flex w-full items-center gap-2 border-t border-line-soft px-4 py-3 text-[0.85rem] font-bold text-brand transition hover:bg-brand-soft"
            >
              <Plus size={16} strokeWidth={2.5} />
              Chuyến mới
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
