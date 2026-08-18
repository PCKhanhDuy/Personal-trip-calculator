import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Pencil, Trash2, UserPlus, Users, X } from 'lucide-react'
import { Avatar, Button, Card, Empty, Input, listItemMotion } from './ui.jsx'

export default function PeoplePanel({ people, usageCount, onAdd, onRename, onRemove }) {
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState('')

  function submit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setName('')
    onAdd(trimmed)
  }

  function commit(id) {
    const trimmed = draft.trim()
    setEditingId(null)
    if (trimmed && trimmed !== people.find((p) => p.id === id)?.name) onRename(id, trimmed)
  }

  return (
    <Card
      icon={Users}
      title="Thành viên"
      subtitle={people.length ? `${people.length} người trong chuyến` : 'Chưa có ai'}
    >
      <form onSubmit={submit} className="no-print flex gap-2">
        <Input
          icon={UserPlus}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên thành viên…"
          aria-label="Tên thành viên"
          maxLength={80}
        />
        <Button type="submit" disabled={!name.trim()} className="shrink-0 px-3.5" aria-label="Thêm thành viên">
          Thêm
        </Button>
      </form>

      <div className="mt-4">
        {people.length === 0 ? (
          <Empty icon={Users} title="Chưa có thành viên">
            Thêm tên từng người trong đoàn. Sau đó mỗi khoản chi sẽ chia đều cho những người bạn chọn.
          </Empty>
        ) : (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {people.map((p, i) => {
                const editing = editingId === p.id
                return (
                  <motion.li
                    key={p.id}
                    layout
                    {...listItemMotion}
                    className="print-plain group flex items-center gap-3 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 transition-colors hover:border-white/[0.12]"
                  >
                    <Avatar name={p.name} index={i} />

                    {editing ? (
                      <>
                        <Input
                          autoFocus
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commit(p.id)
                            if (e.key === 'Escape') setEditingId(null)
                          }}
                          className="min-h-9 py-1.5"
                          maxLength={80}
                        />
                        <button
                          type="button"
                          onClick={() => commit(p.id)}
                          className="shrink-0 rounded-lg p-2 text-emerald-300 hover:bg-emerald-400/10"
                          aria-label="Lưu tên"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-white/[0.08]"
                          aria-label="Huỷ"
                        >
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-white">{p.name}</div>
                          <div className="text-[0.7rem] text-slate-500">
                            {usageCount[p.id] ? `tham gia ${usageCount[p.id]} khoản chi` : 'chưa có khoản nào'}
                          </div>
                        </div>

                        <div className="no-print flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id)
                              setDraft(p.name)
                            }}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
                            aria-label={`Đổi tên ${p.name}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(p)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                            aria-label={`Xoá ${p.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </>
                    )}
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </Card>
  )
}
