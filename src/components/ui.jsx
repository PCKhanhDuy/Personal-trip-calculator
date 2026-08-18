import { forwardRef } from 'react'
import { motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'

/* --------------------------------- Card --------------------------------- */

export function Card({ icon: Icon, title, subtitle, right, children, className = '', bodyClass = '' }) {
  return (
    <section
      className={`card-shadow overflow-hidden rounded-2xl border border-line bg-surface ${className}`}
    >
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon size={18} strokeWidth={2.2} />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-[0.95rem] font-bold tracking-tight text-fg">{title}</h2>
              {subtitle && <p className="mt-0.5 truncate text-[0.8rem] text-fg-muted">{subtitle}</p>}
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
      <label htmlFor={htmlFor} className="text-[0.8rem] font-semibold text-fg-muted">
        {children}
      </label>
      {hint && <span className="text-[0.75rem] text-fg-subtle">{hint}</span>}
    </div>
  )
}

// text-base ở mobile để iOS không tự phóng to khi focus
const fieldBase =
  'w-full min-h-11 rounded-xl border border-line bg-raised px-3.5 py-2.5 text-base sm:text-[0.9rem] font-medium text-fg placeholder:font-normal placeholder:text-fg-subtle outline-none transition duration-150 hover:border-fg-subtle focus:border-brand focus:ring-4 focus:ring-brand/20'

export const Input = forwardRef(function Input({ className = '', icon: Icon, ...props }, ref) {
  if (!Icon) return <input ref={ref} {...props} className={`${fieldBase} ${className}`} />
  return (
    <div className="relative">
      <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle" />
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
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle"
      />
    </div>
  )
}

/** Option nền phải đặt thủ công, trình duyệt không thừa hưởng màu của select. */
export function Option({ children, ...props }) {
  return (
    <option {...props} className="bg-surface text-fg">
      {children}
    </option>
  )
}

/* -------------------------------- Buttons ------------------------------- */

const VARIANTS = {
  primary:
    'bg-brand text-brand-ink hover:brightness-110 focus-visible:ring-brand/40 disabled:bg-raised disabled:text-fg-subtle disabled:brightness-100',
  soft: 'bg-raised text-fg border border-line hover:border-fg-subtle focus-visible:ring-fg/20 disabled:text-fg-subtle',
  ghost: 'text-fg-muted hover:bg-raised hover:text-fg focus-visible:ring-fg/20',
  danger: 'bg-neg/12 text-neg border border-neg/25 hover:bg-neg/20 focus-visible:ring-neg/30',
}

export function Button({ variant = 'primary', icon: Icon, children, className = '', ...props }) {
  return (
    <motion.button
      whileTap={props.disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[0.9rem] font-bold outline-none transition duration-150 focus-visible:ring-4 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    >
      {Icon && <Icon size={16} strokeWidth={2.4} />}
      {children}
    </motion.button>
  )
}

export function IconButton({ icon: Icon, label, tone = 'ghost', className = '', ...props }) {
  const tones = {
    ghost: 'text-fg-muted hover:bg-raised hover:text-fg',
    danger: 'text-fg-muted hover:bg-neg/15 hover:text-neg',
  }
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      title={label}
      aria-label={label}
      {...props}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-fg/25 ${tones[tone]} ${className}`}
    >
      <Icon size={17} strokeWidth={2.2} />
    </motion.button>
  )
}

/* --------------------------------- Bits --------------------------------- */

export function Stat({ label, value, hint, tone = 'default' }) {
  const tones = { default: 'text-fg', good: 'text-pos', bad: 'text-neg' }
  return (
    <div className="rounded-xl border border-line-soft bg-raised px-3.5 py-3">
      <div className="text-[0.78rem] font-semibold text-fg-muted">{label}</div>
      <div className={`mt-0.5 text-lg font-extrabold tabular-nums tracking-tight sm:text-xl ${tones[tone]}`}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[0.75rem] text-fg-subtle">{hint}</div>}
    </div>
  )
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line px-4 py-8 text-center">
      {Icon && (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-fg-subtle">
          <Icon size={20} strokeWidth={1.8} />
        </span>
      )}
      {title && <p className="text-[0.9rem] font-bold text-fg">{title}</p>}
      <p className="max-w-[20rem] text-[0.82rem] leading-relaxed text-fg-muted">{children}</p>
    </div>
  )
}

export function Avatar({ name, index = 0, size = 'md', muted = false }) {
  const sizes = { sm: 'h-7 w-7 text-[0.72rem]', md: 'h-9 w-9 text-sm', lg: 'h-11 w-11 text-base' }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-extrabold ${sizes[size]} ${
        muted ? 'bg-raised text-fg-subtle' : avatarTone(index)
      }`}
    >
      {initials(name)}
    </span>
  )
}

/* Màu avatar cố ý dùng màu thật (không theo token) để phân biệt người với nhau,
   và đủ đậm để đọc được trên cả nền sáng lẫn nền tối. */
const AVATAR_TONES = [
  'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
  'bg-sky-500/20 text-sky-700 dark:text-sky-300',
  'bg-violet-500/20 text-violet-700 dark:text-violet-300',
  'bg-amber-500/25 text-amber-700 dark:text-amber-300',
  'bg-rose-500/20 text-rose-700 dark:text-rose-300',
  'bg-teal-500/20 text-teal-700 dark:text-teal-300',
  'bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300',
  'bg-lime-500/25 text-lime-700 dark:text-lime-300',
]

export const avatarTone = (index) => AVATAR_TONES[index % AVATAR_TONES.length]

export function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  // Tên người Việt: chữ cuối mới là tên gọi
  return parts[parts.length - 1].slice(0, 1).toUpperCase()
}

export const listItemMotion = {
  initial: { opacity: 0, y: -6, scale: 0.985 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, height: 0, marginBottom: 0, scale: 0.97 },
  transition: { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 },
}
