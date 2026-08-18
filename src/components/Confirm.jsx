import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { TriangleAlert } from 'lucide-react'
import { Button } from './ui.jsx'

/**
 * Hộp thoại xác nhận thay cho window.confirm.
 *   const [confirm, confirmDialog] = useConfirm()
 *   if (await confirm({ title: '…', message: '…' })) { … }
 */
export function useConfirm() {
  const [state, setState] = useState(null)

  const confirm = useCallback(
    (options) => new Promise((resolve) => setState({ ...options, resolve })),
    []
  )

  const close = (answer) => {
    state?.resolve(answer)
    setState(null)
  }

  const dialog = (
    <AnimatePresence>
      {state && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => close(false)}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="card-shadow w-full max-w-sm rounded-2xl border border-line bg-surface p-5"
          >
            <div className="flex gap-3.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  state.tone === 'danger' ? 'bg-neg/15 text-neg' : 'bg-warn/15 text-warn'
                }`}
              >
                <TriangleAlert size={19} strokeWidth={2.2} />
              </span>
              <div className="min-w-0 pt-0.5">
                <h3 className="text-[0.95rem] font-bold text-fg">{state.title}</h3>
                {state.message && (
                  <p className="mt-1.5 whitespace-pre-line text-[0.85rem] leading-relaxed text-fg-muted">
                    {state.message}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <Button variant="soft" className="flex-1" onClick={() => close(false)} autoFocus>
                Thôi
              </Button>
              <Button
                variant={state.tone === 'danger' ? 'danger' : 'primary'}
                className="flex-1"
                onClick={() => close(true)}
              >
                {state.confirmText || 'Đồng ý'}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  return [confirm, dialog]
}
