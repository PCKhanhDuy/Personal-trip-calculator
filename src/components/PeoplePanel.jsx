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
    <Card icon={Users} title="Thành viên" subtitle={people.length ? `${people.length} người` : 'Chưa có ai'}>
      <form onSubmit={submit} className="no-print flex gap-2">
        <Input
          icon={UserPlus}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên người đi cùng"
          aria-label="Tên người đi cùng"
          maxLength={80}
        />
        <Button type="submit" disabled={!name.trim()} className="shrink-0 px-4">
          Thêm
        </Button>
      </form>

      <div className="mt-4">
        {people.length === 0 ? (
          <Empty icon={Users} title="Chưa có ai">
            Thêm tên từng người trong đoàn để bắt đầu.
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
                    className="group flex items-center gap-3 overflow-hidden rounded-xl border border-line-soft bg-raised px-3 py-2.5 transition-colors hover:border-line"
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
                          className="shrink-0 rounded-lg p-2 text-pos hover:bg-pos/12"
                          aria-label="Lưu tên"
                        >
                          <Check size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="shrink-0 rounded-lg p-2 text-fg-muted hover:bg-surface"
                          aria-label="Bỏ qua"
                        >
                          <X size={17} />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[0.92rem] font-semibold text-fg">{p.name}</div>
                          <div className="text-[0.75rem] text-fg-subtle">
                            {usageCount[p.id] ? `${usageCount[p.id]} khoản` : 'chưa có khoản nào'}
                          </div>
                        </div>

                        <div className="no-print flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id)
                              setDraft(p.name)
                            }}
                            className="rounded-lg p-2 text-fg-muted transition hover:bg-surface hover:text-fg"
                            aria-label={`Sửa tên ${p.name}`}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(p)}
                            className="rounded-lg p-2 text-fg-muted transition hover:bg-neg/15 hover:text-neg"
                            aria-label={`Xoá ${p.name}`}
                          >
                            <Trash2 size={16} />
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
