import { forwardRef } from 'react'
import { motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'

/* --------------------------------- Card --------------------------------- */

export function Card({ icon: Icon, title, subtitle, right, children, className = '', bodyClass = '' }) {
  return (
    <section
      className={`card-sheen print-plain overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-900/70 backdrop-blur-xl ${className}`}
    >
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-emerald-300 ring-1 ring-white/[0.06]">
                <Icon size={17} strokeWidth={2.2} />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-[0.9rem] font-semibold tracking-tight text-white">{title}</h2>
              {subtitle && <p className="mt-0.5 truncate text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {right && <div className="shrink-0">{right}</div>}
        </header>
      )}
      <div className={`p-4 sm:p-5 ${bodyClass}`}>{children}</div>
    </section>
  )
}

/* -------------------------------- Fields -------------------------------- */

export function Label({ children, htmlFor, hint }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-slate-400">
        {children}
      </label>
      {hint && <span className="text-[0.7rem] text-slate-500">{hint}</span>}
    </div>
  )
}

// text-base ở mobile để iOS không tự phóng to khi focus, thu nhỏ lại từ sm trở lên
const fieldBase =
  'w-full min-h-11 rounded-xl border border-white/[0.08] bg-ink-950/60 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-slate-500 outline-none transition duration-150 hover:border-white/[0.14] focus:border-emerald-400/60 focus:ring-4 focus:ring-emerald-400/10'

export const Input = forwardRef(function Input({ className = '', icon: Icon, ...props }, ref) {
  if (!Icon) return <input ref={ref} {...props} className={`${fieldBase} ${className}`} />
  return (
    <div className="relative">
      <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      <input ref={ref} {...props} className={`${fieldBase} pl-10 ${className}`} />
    </div>
  )
})

export function Select({ className = '', ...props }) {
  return (
    <div className="relative">
      <select {...props} className={`${fieldBase} cursor-pointer appearance-none pr-10 ${className}`} />
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
      />
    </div>
  )
}

/* -------------------------------- Buttons ------------------------------- */

const VARIANTS = {
  primary:
    'bg-emerald-400 text-ink-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-300 focus-visible:ring-emerald-400/40 disabled:bg-white/[0.06] disabled:text-slate-500 disabled:shadow-none',
  soft: 'bg-white/[0.06] text-slate-100 hover:bg-white/[0.1] focus-visible:ring-white/20 disabled:text-slate-600',
  ghost: 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 focus-visible:ring-white/20',
  danger: 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 focus-visible:ring-rose-400/30',
}

export function Button({ variant = 'primary', icon: Icon, children, className = '', ...props }) {
  return (
    <motion.button
      whileTap={props.disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold outline-none transition-colors duration-150 focus-visible:ring-4 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    >
      {Icon && <Icon size={16} strokeWidth={2.4} />}
      {children}
    </motion.button>
  )
}

export function IconButton({ icon: Icon, label, tone = 'ghost', className = '', ...props }) {
  const tones = {
    ghost: 'text-slate-400 hover:bg-white/[0.08] hover:text-white',
    danger: 'text-slate-400 hover:bg-rose-500/15 hover:text-rose-300',
  }
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      title={label}
      aria-label={label}
      {...props}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/25 ${tones[tone]} ${className}`}
    >
      <Icon size={16} strokeWidth={2.2} />
    </motion.button>
  )
}

/* --------------------------------- Bits --------------------------------- */

export function Stat({ label, value, hint, tone = 'default' }) {
  const tones = { default: 'text-white', good: 'text-emerald-300', bad: 'text-rose-300' }
  return (
    <div className="print-plain rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
      <div className="text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-slate-400">{label}</div>
      <div className={`mt-1 text-lg font-bold tabular-nums tracking-tight sm:text-xl ${tones[tone]}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[0.7rem] text-slate-500">{hint}</div>}
    </div>
  )
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/[0.1] px-4 py-9 text-center">
      {Icon && (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.04] text-slate-500">
          <Icon size={19} strokeWidth={1.8} />
        </span>
      )}
      {title && <p className="text-sm font-semibold text-slate-300">{title}</p>}
      <p className="max-w-[22rem] text-xs leading-relaxed text-slate-500">{children}</p>
    </div>
  )
}

export function Avatar({ name, index = 0, size = 'md', muted = false }) {
  const sizes = {
    sm: 'h-7 w-7 text-[0.7rem]',
    md: 'h-9 w-9 text-sm',
    lg: 'h-11 w-11 text-base',
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ${sizes[size]} ${
        muted ? 'bg-white/[0.04] text-slate-500 ring-white/[0.06]' : avatarTone(index)
      }`}
    >
      {initials(name)}
    </span>
  )
}

const AVATAR_TONES = [
  'bg-emerald-400/15 text-emerald-300 ring-emerald-400/25',
  'bg-sky-400/15 text-sky-300 ring-sky-400/25',
  'bg-violet-400/15 text-violet-300 ring-violet-400/25',
  'bg-amber-400/15 text-amber-300 ring-amber-400/25',
  'bg-rose-400/15 text-rose-300 ring-rose-400/25',
  'bg-teal-400/15 text-teal-300 ring-teal-400/25',
  'bg-fuchsia-400/15 text-fuchsia-300 ring-fuchsia-400/25',
  'bg-lime-400/15 text-lime-300 ring-lime-400/25',
]

export const avatarTone = (index) => AVATAR_TONES[index % AVATAR_TONES.length]

export function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  // Tên người Việt: chữ cuối là tên gọi, lấy chữ cái đầu của nó
  return parts[parts.length - 1].slice(0, 1).toUpperCase()
}

/* ---------------------------- hiệu ứng dùng chung ---------------------------- */

export const listItemMotion = {
  initial: { opacity: 0, y: -6, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, height: 0, marginBottom: 0, scale: 0.97 },
  transition: { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 },
}
