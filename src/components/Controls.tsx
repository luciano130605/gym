import { motion } from 'motion/react'
import { useId, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { haptic } from '../lib/haptics'
import { Check, Eye, EyeOff } from './Icons'

/** Campo de texto delineado (Material 3) con etiqueta que flota. */
export function TextField({
  label,
  value,
  onChange,
  type = 'text',
  error,
  autoComplete,
  inputMode,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: 'text' | 'email' | 'password'
  error?: string
  autoComplete?: string
  inputMode?: 'email' | 'text' | 'tel' | 'numeric'
}) {
  const id = useId()
  const [focus, setFocus] = useState(false)
  const [show, setShow] = useState(false)
  const up = focus || value.length > 0
  return (
    <div>
      <div className={cn('relative h-14 rounded-[16px] border-2 bg-white transition-colors', error ? 'border-coral' : focus ? 'border-blue' : 'border-line')}>
        <motion.label
          htmlFor={id}
          className={cn('pointer-events-none absolute left-3.5 origin-left px-1', error ? 'text-coral' : focus ? 'text-blue' : 'text-mute')}
          animate={up ? { y: -10, scale: 0.78, backgroundColor: 'var(--surface)' } : { y: 15, scale: 1, backgroundColor: 'rgba(255,255,255,0)' }}
          transition={{ type: 'spring', stiffness: 500, damping: 36 }}
          style={{ top: 0, fontWeight: 600, fontSize: 16 }}
        >
          {label}
        </motion.label>
        <input
          id={id}
          type={type === 'password' && show ? 'text' : type}
          value={value}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-invalid={!!error}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChange={(e) => onChange(e.target.value)}
          className="h-full w-full rounded-[14px] bg-transparent px-[18px] pt-1 text-[16px] font-medium outline-none"
        />
        {type === 'password' && (
          <button type="button" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow(!show)} className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-mute">
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      {error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 ml-4 text-[13px] font-semibold text-coral">
          {error}
        </motion.p>
      )}
    </div>
  )
}

/** Chip de filtro (Material 3). */
export function Chip({ on, onClick, children }: { on?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      aria-pressed={on}
      onClick={() => {
        haptic()
        onClick?.()
      }}
      className={cn('flex h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors', on ? 'bg-blue text-white' : 'bg-white')}
    >
      {on && <Check size={15} />}
      {children}
    </motion.button>
  )
}

/** Botones segmentados (Material 3) con píldora que se desliza. */
export function Segmented<T extends string>({ value, options, onChange, dark }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; dark?: boolean }) {
  const layout = useId()
  return (
    <div role="tablist" className={cn('flex rounded-[18px] p-1', dark ? 'bg-coal' : 'bg-white')}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(o.value)} className={cn('relative h-11 flex-1 rounded-[14px] text-[14.5px] font-bold transition-colors', on ? 'text-white' : dark ? 'text-white/60' : 'text-mute')}>
            {on && <motion.span layoutId={layout} className="absolute inset-0 rounded-[14px] bg-ink" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Botón principal con brillo que lo recorre (estilo 21st). */
export function CTA({ children, onClick, tone = 'blue', type = 'button', disabled, className }: { children: ReactNode; onClick?: () => void; tone?: 'blue' | 'coral' | 'ink'; type?: 'button' | 'submit'; disabled?: boolean; className?: string }) {
  const bg = { blue: 'bg-blue shadow-[0_14px_28px_-14px_rgba(45,59,255,.8)]', coral: 'bg-coral shadow-[0_14px_28px_-14px_rgba(255,91,58,.8)]', ink: 'bg-ink' }[tone]
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={{ scale: 0.97 }}
      onClick={() => {
        haptic(12)
        onClick?.()
      }}
      className={cn('shimmer relative flex h-[58px] w-full items-center justify-between overflow-hidden rounded-[20px] px-5 text-[16px] font-bold text-white disabled:opacity-60', bg, className)}
    >
      {children}
    </motion.button>
  )
}

/** Interruptor (Material 3) con el pulgar que se agranda al prenderse. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn('relative h-8 w-[52px] shrink-0 rounded-full border-2 transition-colors', on ? 'border-blue bg-blue' : 'border-line bg-line')}>
      <motion.span className="absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full bg-[#fff] text-blue shadow" animate={{ left: on ? 24 : 4, width: on ? 22 : 18, height: on ? 22 : 18 }} transition={{ type: 'spring', stiffness: 600, damping: 32 }}>
        {on && <Check size={13} />}
      </motion.span>
    </button>
  )
}
