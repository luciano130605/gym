import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CTA } from '../components/Controls'
import { Back, Bolt, Card, Check, Copy, Lock, Upload, Wallet, Whatsapp } from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { cn } from '../lib/cn'
import { memberNo, money, planOf } from '../lib/gym'
import { haptic } from '../lib/haptics'
import { BANK, BRAND_NAME, CASH_OFF, cardBrand, cashCode, cashPrice, cvvLength, formatCard, formatExpiry, validateCard, whatsappLink } from '../lib/pay'
import type { PayMethod } from '../lib/types'
import { useStore } from '../store/AppStore'

type Step = 'choose' | 'transfer' | 'card' | 'mp' | 'cash' | 'processing' | 'done'

/** Pagar la cuota: elegís cómo y te guía paso a paso. */
export function PaySheet({ open, onClose, start }: { open: boolean; onClose: () => void; start?: PayMethod }) {
  const [step, setStep] = useState<Step>('choose')
  const [doneMsg, setDoneMsg] = useState({ title: '¡Pagado!', sub: '' })
  useEffect(() => {
    if (open) setStep(start ?? 'choose')
  }, [open, start])

  const finish = (title: string, sub: string) => {
    setDoneMsg({ title, sub })
    setStep('done')
    haptic([10, 40, 18])
  }

  return (
    <Sheet open={open} onClose={onClose} label="Pagar la cuota">
      <div className="max-h-[80vh] overflow-y-auto [scrollbar-width:none]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
            {step === 'choose' && <Choose onPick={setStep} />}
            {step === 'transfer' && <Transfer onBack={() => setStep('choose')} onDone={finish} />}
            {step === 'card' && <CardFlow onBack={() => setStep('choose')} onProcessing={() => setStep('processing')} onDone={finish} />}
            {step === 'mp' && <MercadoPago onBack={() => setStep('choose')} onProcessing={() => setStep('processing')} onDone={finish} />}
            {step === 'cash' && <Cash onBack={() => setStep('choose')} onDone={finish} />}
            {step === 'processing' && <Processing />}
            {step === 'done' && <Done {...doneMsg} onClose={onClose} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </Sheet>
  )
}

/* ---------- 1. elegir ---------- */

function Choose({ onPick }: { onPick: (s: Step) => void }) {
  const { user } = useStore()
  if (!user) return null
  const plan = planOf(user.planId)
  const opts: { id: Step; icon: ReactNode; tone: string; title: string; sub: string; price?: ReactNode }[] = [
    { id: 'transfer', icon: <Bolt size={20} />, tone: 'bg-sky text-blue', title: 'Transferencia', sub: 'Copiás el alias y subís el comprobante' },
    { id: 'card', icon: <Card size={20} />, tone: 'bg-ink text-white', title: 'Tarjeta', sub: 'Débito o crédito, hasta 3 cuotas sin interés' },
    { id: 'mp', icon: <Wallet size={20} />, tone: 'bg-[#E3F4FF] text-[#0A7BC4]', title: 'Mercado Pago', sub: 'Con tu dinero en cuenta o tarjetas guardadas' },
    {
      id: 'cash',
      icon: <span className="text-[17px] font-bold">$</span>,
      tone: 'bg-[#DCF7E6] text-go',
      title: 'Efectivo',
      sub: 'En recepción, cuando venís',
      price: (
        <span className="text-right">
          <span className="block text-[12px] text-mute line-through">{money(plan.price)}</span>
          <b className="text-go">{money(cashPrice(plan.price))}</b>
        </span>
      ),
    },
  ]
  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <div className="cap">{plan.name} · 1 mes</div>
          <div className="display text-[44px]">{money(plan.price)}</div>
        </div>
      </div>
      <p className="cap mt-3 mb-2 ml-1">¿Cómo pagás?</p>
      <div className="space-y-2">
        {opts.map((o, i) => (
          <motion.button
            key={o.id}
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onPick(o.id)}
            className="flex w-full items-center gap-3 rounded-[20px] bg-white px-3.5 py-3 text-left"
          >
            <span className={cn('grid size-11 shrink-0 place-items-center rounded-[14px]', o.tone)}>{o.icon}</span>
            <span className="min-w-0 flex-1">
              <b className="flex items-center gap-1.5 text-[15px]">
                {o.title}
                {o.id === 'cash' && <span className="rounded-full bg-go px-1.5 py-0.5 text-[11px] text-white">−{CASH_OFF * 100}%</span>}
              </b>
              <span className="cap block">{o.sub}</span>
            </span>
            {o.price}
          </motion.button>
        ))}
      </div>
      <p className="mt-3 flex items-center justify-center gap-1 text-[11.5px] text-mute">
        <Lock size={12} />
        Demo: no se cobra nada de verdad.
      </p>
    </div>
  )
}

function Head({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <button type="button" onClick={onBack} aria-label="Volver" className="-ml-1 grid size-9 place-items-center rounded-full bg-white">
        <Back size={18} />
      </button>
      <b className="flex-1 text-[17px]">{title}</b>
      {right}
    </div>
  )
}

/* ---------- transferencia ---------- */

function CopyRow({ label, value, shown }: { label: string; value: string; shown?: string }) {
  const toast = useToast()
  const [ok, setOk] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      /* navegador sin permiso: igual mostramos el valor */
    }
    haptic(8)
    setOk(true)
    toast(`${label} copiado`)
    window.setTimeout(() => setOk(false), 1400)
  }
  return (
    <div className="flex items-center gap-3 border-line px-3.5 py-2.5 [&+&]:border-t">
      <span className="min-w-0 flex-1">
        <span className="cap block">{label}</span>
        <b className="block truncate font-mono text-[14.5px]">{shown ?? value}</b>
      </span>
      <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={copy} aria-label={`Copiar ${label}`} className={cn('flex h-9 items-center gap-1.5 rounded-[12px] px-3 text-[13px] font-bold transition-colors', ok ? 'bg-go text-white' : 'bg-bone')}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={ok ? 'ok' : 'cp'} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} className="flex items-center gap-1.5">
            {ok ? <Check size={15} /> : <Copy size={15} />}
            {ok ? 'Listo' : 'Copiar'}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </div>
  )
}

function Transfer({ onBack, onDone }: { onBack: () => void; onDone: (t: string, s: string) => void }) {
  const { user, dispatch } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])
  if (!user) return null
  const price = planOf(user.planId).price
  const pick = (f: File | undefined) => {
    if (!f) return
    setFile(f)
    setPreview(f.type.startsWith('image/') ? URL.createObjectURL(f) : null)
  }
  const send = (proof: string) => {
    dispatch({ type: 'fee/request', method: 'transfer', now: Date.now(), amount: price, status: 'review', proof })
    onDone('¡Recibido!', 'Revisamos el comprobante y te acreditamos la cuota en el día.')
  }
  const wpText = `Hola! Soy ${user.name} (socio #${memberNo(user.id)}). Te mando el comprobante de la transferencia de la cuota: ${money(price)}.`

  return (
    <div>
      <Head title="Transferencia" onBack={onBack} />
      <div className="overflow-hidden rounded-[22px] bg-white">
        <CopyRow label="Alias" value={BANK.alias} />
        <CopyRow label="CBU" value={BANK.cbu} />
        <CopyRow label="Monto" value={String(price)} shown={money(price)} />
      </div>
      <p className="cap mt-2 ml-1">
        {BANK.holder} · CUIT {BANK.cuit} · {BANK.bank}
      </p>

      <p className="mt-5 mb-2 ml-1 text-[15px] font-bold">¿Ya transferiste? Mandanos el comprobante</p>
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <AnimatePresence mode="wait" initial={false}>
        {file ? (
          <motion.div key="file" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-3 rounded-[20px] bg-white p-2.5">
            {preview ? <img src={preview} alt="" className="size-14 rounded-[12px] object-cover" /> : <span className="grid size-14 place-items-center rounded-[12px] bg-sky text-[12px] font-bold text-blue">PDF</span>}
            <span className="min-w-0 flex-1">
              <b className="block truncate text-[14px]">{file.name}</b>
              <span className="cap">{(file.size / 1024).toFixed(0)} KB</span>
            </span>
            <button type="button" onClick={() => setFile(null)} className="px-2 text-[13px] font-semibold text-mute">
              Cambiar
            </button>
          </motion.div>
        ) : (
          <motion.button key="drop" type="button" whileTap={{ scale: 0.98 }} onClick={() => input.current?.click()} className="flex w-full flex-col items-center rounded-[20px] border-2 border-dashed border-line bg-white/60 py-5">
            <Upload size={26} className="text-blue" />
            <b className="mt-1.5 text-[14.5px]">Subir foto o PDF</b>
            <span className="cap">la captura de tu banco sirve</span>
          </motion.button>
        )}
      </AnimatePresence>

      <CTA tone="coral" disabled={!file} onClick={() => file && send(file.name)} className="mt-3">
        <span>Enviar comprobante</span>
        <span aria-hidden>→</span>
      </CTA>
      <div className="my-3 flex items-center gap-3 text-[12px] text-mute">
        <span className="h-px flex-1 bg-line" />o<span className="h-px flex-1 bg-line" />
      </div>
      <a
        href={whatsappLink(wpText)}
        target="_blank"
        rel="noreferrer"
        onClick={() => window.setTimeout(() => send('WhatsApp'), 300)}
        className="flex h-[54px] items-center justify-center gap-2 rounded-[18px] bg-[#25D366] font-bold text-white"
      >
        <Whatsapp size={22} />
        Mandarlo por WhatsApp
      </a>
    </div>
  )
}

/* ---------- tarjeta, paso a paso ---------- */

function CardFlow({ onBack, onProcessing, onDone }: { onBack: () => void; onProcessing: () => void; onDone: (t: string, s: string) => void }) {
  const { user, dispatch } = useStore()
  const [n, setN] = useState(0)
  const [c, setC] = useState({ number: '', expiry: '', cvv: '', name: '', dni: '' })
  const [installments, setInstallments] = useState(1)
  const [save, setSave] = useState(true)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [flip, setFlip] = useState(false)
  if (!user) return null
  const price = planOf(user.planId).price
  const brand = cardBrand(c.number)
  const errs = validateCard(c)
  const steps: { title: string; keys: (keyof typeof c)[] }[] = [
    { title: 'Número de la tarjeta', keys: ['number'] },
    { title: 'Vencimiento y código', keys: ['expiry', 'cvv'] },
    { title: 'Titular', keys: ['name', 'dni'] },
    { title: 'Revisá y pagá', keys: [] },
  ]
  const cur = steps[n]!
  const stepOk = cur.keys.every((k) => !errs[k])
  const set = (k: keyof typeof c, v: string) => setC((x) => ({ ...x, [k]: v }))
  const next = () => {
    setTouched((t) => ({ ...t, ...Object.fromEntries(cur.keys.map((k) => [k, true])) }))
    if (!stepOk) return haptic([20, 30, 20])
    setFlip(false)
    if (n < steps.length - 1) return setN(n + 1)
    onProcessing()
    window.setTimeout(() => {
      dispatch({ type: 'fee/pay', method: 'card', now: Date.now(), last4: c.number.replace(/\D/g, '').slice(-4) })
      onDone('¡Pagado!', `Se cobró ${money(price)}${installments > 1 ? ` en ${installments} cuotas de ${money(Math.round(price / installments))}` : ''} a tu ${BRAND_NAME[brand]} terminada en ${c.number.replace(/\D/g, '').slice(-4)}.`)
    }, 1800)
  }
  const err = (k: keyof typeof c) => (touched[k] ? errs[k] : undefined)

  return (
    <div>
      <Head
        title="Tarjeta"
        onBack={() => (n ? (setFlip(false), setN(n - 1)) : onBack())}
        right={<span className="cap">Paso {n + 1} de {steps.length}</span>}
      />
      <div className="mb-3 flex gap-1">
        {steps.map((_, i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <motion.span className="block h-full bg-blue" animate={{ width: i <= n ? '100%' : '0%' }} transition={{ duration: 0.35 }} />
          </span>
        ))}
      </div>

      <CardPreview {...c} brand={brand} flip={flip} />

      <b className="mt-4 mb-2 ml-1 block text-[15px]">{cur.title}</b>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={n} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }} className="space-y-2.5">
          {n === 0 && <Field label="Número" value={formatCard(c.number)} onChange={(v) => set('number', v.replace(/\D/g, ''))} inputMode="numeric" autoComplete="cc-number" error={err('number')} autoFocus right={brand !== 'unknown' && <BrandTag brand={brand} />} />}
          {n === 1 && (
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Vence (MM/AA)" value={c.expiry} onChange={(v) => set('expiry', formatExpiry(v))} inputMode="numeric" autoComplete="cc-exp" error={err('expiry')} autoFocus />
              <Field label="Código" value={c.cvv} onChange={(v) => set('cvv', v.replace(/\D/g, '').slice(0, cvvLength(brand)))} inputMode="numeric" autoComplete="cc-csc" error={err('cvv')} onFocus={() => setFlip(true)} onBlur={() => setFlip(false)} secret />
            </div>
          )}
          {n === 2 && (
            <>
              <Field label="Nombre y apellido" value={c.name} onChange={(v) => set('name', v)} autoComplete="cc-name" error={err('name')} autoFocus />
              <Field label="DNI del titular" value={c.dni} onChange={(v) => set('dni', v.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" error={err('dni')} />
            </>
          )}
          {n === 3 && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[1, 3].map((q) => (
                  <button key={q} type="button" onClick={() => setInstallments(q)} className={cn('rounded-[16px] border-2 px-3 py-2.5 text-left', q === installments ? 'border-blue bg-sky' : 'border-transparent bg-white', brand === 'unknown' && q > 1 && 'opacity-40')}>
                    <b className="block text-[15px]">{q === 1 ? '1 pago' : `${q} cuotas`}</b>
                    <span className="cap">{money(Math.round(price / q))}</span>
                  </button>
                ))}
                <span className="flex items-center text-[12px] leading-tight text-mute">sin interés</span>
              </div>
              <label className="flex items-center gap-3 rounded-[16px] bg-white px-3.5 py-3">
                <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="size-5 accent-blue" />
                <span className="flex-1 text-[14px]">
                  <b>Débito automático</b>
                  <span className="cap block">Se cobra solo cada mes y te avisamos antes</span>
                </span>
              </label>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <CTA tone={n === 3 ? 'coral' : 'blue'} onClick={next} className="mt-4">
        <span>{n === 3 ? `Pagar ${money(price)}` : 'Seguir'}</span>
        <span aria-hidden>→</span>
      </CTA>
      <p className="mt-2.5 flex items-center justify-center gap-1 text-[11.5px] text-mute">
        <Lock size={12} />
        Demo: no guardamos ni cobramos tarjetas. Probá con 4509 9535 6623 3704.
      </p>
    </div>
  )
}

function BrandTag({ brand }: { brand: string }) {
  return (
    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="rounded-[8px] bg-ink px-2 py-1 text-[11px] font-bold text-white uppercase">
      {BRAND_NAME[brand as keyof typeof BRAND_NAME]}
    </motion.span>
  )
}

function CardPreview({ number, expiry, name, cvv, brand, flip }: { number: string; expiry: string; name: string; cvv: string; brand: string; flip: boolean }) {
  const digits = number.replace(/\D/g, '')
  // lo escrito + puntitos en lo que falta, agrupado como la tarjeta real
  const groups = brand === 'amex' ? [4, 6, 5] : [4, 4, 4, 4]
  let i = 0
  const masked = groups.map((g) => Array.from({ length: g }, () => digits[i++] ?? '•').join('')).join(' ')
  const bg = { visa: '#2D3BFF', master: '#0E0E10', amex: '#13854A', naranja: '#FF5B3A', cabal: '#1B4E9B', unknown: '#3A3A44' }[brand]
  return (
    <div className="[perspective:1000px]">
      <motion.div className="relative mx-auto aspect-[1.586] w-full max-w-[330px] [transform-style:preserve-3d]" animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }}>
        <motion.div className="absolute inset-0 overflow-hidden rounded-[22px] p-5 text-white [backface-visibility:hidden]" animate={{ backgroundColor: bg }}>
          <span aria-hidden className="absolute -top-10 -right-10 size-[150px] rounded-full bg-white/10" />
          <span aria-hidden className="absolute -bottom-16 left-10 size-[160px] rounded-full bg-white/5" />
          <div className="relative flex items-center justify-between">
            <span className="h-7 w-10 rounded-[6px] bg-gradient-to-br from-[#F5D77A] to-[#C9A23A]" />
            <AnimatePresence mode="wait">
              <motion.b key={brand} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="text-[14px] tracking-wide uppercase italic">
                {brand === 'unknown' ? '' : BRAND_NAME[brand as keyof typeof BRAND_NAME]}
              </motion.b>
            </AnimatePresence>
          </div>
          <div className="relative mt-6 font-mono text-[19px] tracking-[0.06em]">{masked}</div>
          <div className="relative mt-4 flex justify-between text-[12.5px]">
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] opacity-60">TITULAR</span>
              <b className="block truncate uppercase">{name || 'Nombre Apellido'}</b>
            </span>
            <span className="text-right">
              <span className="block text-[10px] opacity-60">VENCE</span>
              <b className="font-mono">{expiry || 'MM/AA'}</b>
            </span>
          </div>
        </motion.div>
        <motion.div className="absolute inset-0 overflow-hidden rounded-[22px] text-white [backface-visibility:hidden] [transform:rotateY(180deg)]" animate={{ backgroundColor: bg }}>
          <div className="mt-6 h-11 bg-ink/80" />
          <div className="mx-5 mt-4 flex items-center gap-2">
            <span className="h-9 flex-1 rounded-[6px] bg-white/85" />
            <span className="grid h-9 w-16 place-items-center rounded-[6px] bg-white font-mono text-[16px] font-bold text-ink">{cvv.replace(/./g, '•') || '•••'}</span>
          </div>
          <p className="mx-5 mt-3 text-[11px] opacity-70">Los números de atrás, al lado de la firma</p>
        </motion.div>
      </motion.div>
    </div>
  )
}

function Field({ label, value, onChange, error, inputMode, autoComplete, autoFocus, right, onFocus, onBlur, secret }: { label: string; value: string; onChange: (v: string) => void; error?: string; inputMode?: 'numeric' | 'text'; autoComplete?: string; autoFocus?: boolean; right?: ReactNode; onFocus?: () => void; onBlur?: () => void; secret?: boolean }) {
  const [focus, setFocus] = useState(false)
  return (
    <label className="block">
      <span className={cn('flex h-[60px] items-center gap-2 rounded-[16px] border-2 bg-white px-3.5 transition-colors', error ? 'border-coral' : focus ? 'border-blue' : 'border-line')}>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-[11.5px] font-semibold', error ? 'text-coral' : focus ? 'text-blue' : 'text-mute')}>{label}</span>
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            inputMode={inputMode}
            autoComplete={autoComplete}
            autoFocus={autoFocus}
            type={secret ? 'password' : 'text'}
            onFocus={() => (setFocus(true), onFocus?.())}
            onBlur={() => (setFocus(false), onBlur?.())}
            className="w-full bg-transparent font-mono text-[17px] font-semibold outline-none"
          />
        </span>
        {right}
      </span>
      <AnimatePresence>
        {error && (
          <motion.span initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-1 ml-1 block text-[12.5px] font-semibold text-coral">
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </label>
  )
}

/* ---------- Mercado Pago ---------- */

function MercadoPago({ onBack, onProcessing, onDone }: { onBack: () => void; onProcessing: () => void; onDone: (t: string, s: string) => void }) {
  const { user, dispatch } = useStore()
  if (!user) return null
  const price = planOf(user.planId).price
  const go = () => {
    onProcessing()
    window.setTimeout(() => {
      dispatch({ type: 'fee/pay', method: 'mp', now: Date.now() })
      onDone('¡Pagado!', `Mercado Pago confirmó el pago de ${money(price)}.`)
    }, 2200)
  }
  return (
    <div>
      <Head title="Mercado Pago" onBack={onBack} />
      <div className="rounded-[22px] bg-white p-4">
        <ol className="space-y-3 text-[14.5px]">
          {['Te llevamos a Mercado Pago', 'Pagás con dinero en cuenta, tarjeta o cuotas', 'Volvés acá y la cuota queda al día sola'].map((t, i) => (
            <motion.li key={t} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.08 } }} className="flex items-center gap-3">
              <b className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E3F4FF] text-[13px] text-[#0A7BC4]">{i + 1}</b>
              {t}
            </motion.li>
          ))}
        </ol>
      </div>
      <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={go} className="mt-4 flex h-[58px] w-full items-center justify-center gap-2 rounded-[18px] bg-[#009EE3] text-[16px] font-bold text-white shadow-[0_14px_28px_-14px_rgba(0,158,227,.9)]">
        <Wallet size={20} />
        Pagar {money(price)} con Mercado Pago
      </motion.button>
      <p className="mt-2.5 text-center text-[11.5px] text-mute">Demo: simula el ida y vuelta. De verdad necesita un servidor con Checkout Pro.</p>
    </div>
  )
}

/* ---------- efectivo ---------- */

function Cash({ onBack, onDone }: { onBack: () => void; onDone: (t: string, s: string) => void }) {
  const { user, dispatch } = useStore()
  if (!user) return null
  const price = planOf(user.planId).price
  const final = cashPrice(price)
  const confirm = () => {
    const code = cashCode(memberNo(user.id))
    dispatch({ type: 'fee/request', method: 'cash', now: Date.now(), amount: final, status: 'cash', code })
    onDone('¡Te esperamos!', `Mostrá el código ${code} en recepción y pagás ${money(final)}.`)
  }
  return (
    <div>
      <Head title="Efectivo en recepción" onBack={onBack} />
      <div className="relative overflow-hidden rounded-[24px] bg-go p-5 text-white">
        <span aria-hidden className="absolute -top-8 -right-8 size-[120px] rounded-full bg-mint/30" />
        <span className="relative inline-block rounded-full bg-white px-2.5 py-1 text-[12.5px] font-bold text-go">Ahorrás {money(price - final)}</span>
        <div className="relative mt-3 flex items-end gap-3">
          <span className="display text-[52px] leading-none">{money(final)}</span>
          <span className="pb-1.5 text-[16px] line-through opacity-70">{money(price)}</span>
        </div>
        <p className="relative mt-2 text-[13.5px] opacity-85">{CASH_OFF * 100}% menos pagando en efectivo.</p>
      </div>
      <ul className="mt-3 space-y-2 text-[14px]">
        <li className="flex gap-2.5 rounded-[16px] bg-white p-3">
          <Check size={18} className="shrink-0 text-go" />
          Te damos un código y lo mostrás en recepción.
        </li>
        <li className="flex gap-2.5 rounded-[16px] bg-white p-3">
          <Check size={18} className="shrink-0 text-go" />
          Podés seguir entrenando mientras: tenés hasta el día que vence.
        </li>
      </ul>
      <CTA tone="ink" onClick={confirm} className="mt-4">
        <span>Voy a pagar en recepción</span>
        <span aria-hidden>→</span>
      </CTA>
    </div>
  )
}

/* ---------- procesando y listo ---------- */

function Processing() {
  return (
    <div className="flex flex-col items-center py-12">
      <motion.span className="size-16 rounded-full border-[6px] border-line border-t-blue" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} />
      <b className="mt-5 text-[16px]">Procesando el pago…</b>
      <span className="cap mt-1">No cierres la app</span>
    </div>
  )
}

function Done({ title, sub, onClose }: { title: string; sub: string; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <span className="relative grid size-24 place-items-center">
        <motion.span className="absolute inset-0 rounded-full bg-go" initial={{ scale: 1, opacity: 0.4 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ delay: 0.2, duration: 0.8 }} />
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} className="grid size-24 place-items-center rounded-full bg-go text-white">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.4 }} />
          </svg>
        </motion.span>
      </span>
      <b className="display mt-5 text-[38px]">{title}</b>
      <p className="mt-1 max-w-[290px] text-[14.5px] text-mute">{sub}</p>
      <button type="button" onClick={onClose} className="mt-6 h-12 rounded-[16px] bg-ink px-8 font-bold text-white">
        Listo
      </button>
    </div>
  )
}
