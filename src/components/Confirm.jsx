import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle } from 'lucide-react'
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/70 p-4 backdrop-blur-sm sm:items-center"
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
            className="card-sheen w-full max-w-sm rounded-2xl border border-white/10 bg-ink-900 p-5"
          >
            <div className="flex gap-3.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  state.tone === 'danger'
                    ? 'bg-rose-500/12 text-rose-300'
                    : 'bg-amber-400/12 text-amber-300'
                }`}
              >
                <AlertTriangle size={19} strokeWidth={2.2} />
              </span>
              <div className="min-w-0 pt-0.5">
                <h3 className="text-sm font-bold text-white">{state.title}</h3>
                {state.message && (
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-400">
                    {state.message}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <Button variant="soft" className="flex-1" onClick={() => close(false)} autoFocus>
                Huỷ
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
