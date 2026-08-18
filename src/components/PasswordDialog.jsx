import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { KeyRound, Loader2 } from 'lucide-react'
import { Button, Input } from './ui.jsx'

export default function PasswordDialog({ open, error, checking, onSubmit, onCancel }) {
  const [value, setValue] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) {
      setValue('')
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onCancel()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onCancel}
        >
          <motion.form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              if (value.trim()) onSubmit(value)
            }}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="card-shadow w-full max-w-sm rounded-2xl border border-line bg-surface p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warn/15 text-warn">
                <KeyRound size={19} strokeWidth={2.2} />
              </span>
              <div>
                <h3 className="text-[0.95rem] font-bold text-fg">Nhập mật khẩu</h3>
                <p className="text-[0.8rem] text-fg-muted">Sửa và xoá cần mật khẩu.</p>
              </div>
            </div>

            <Input
              ref={inputRef}
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Mật khẩu"
              autoComplete="current-password"
              className="mt-4"
            />

            <div className="h-5 pt-1">
              {error && <p className="text-[0.78rem] font-semibold text-neg">{error}</p>}
            </div>

            <div className="mt-3 flex gap-2">
              <Button type="button" variant="soft" className="flex-1" onClick={onCancel}>
                Thôi
              </Button>
              <Button type="submit" className="flex-1" disabled={!value.trim() || checking}>
                {checking ? <Loader2 size={16} className="animate-spin" /> : 'Mở khoá'}
              </Button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
