import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState, type ReactNode } from 'react'
import { CTA, Segmented, Switch, TextField } from '../components/Controls'
import { Check, Chevron, Upload, Whatsapp } from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { ApiError, api, errorText } from '../lib/api'
import { passwordStrength } from '../lib/auth'
import { cn } from '../lib/cn'
import { DAY, PLANS, fmtDate, fmtLongDate, memberNo, money, planOf, startOfDay } from '../lib/gym'
import { haptic } from '../lib/haptics'
import { GYM_WHATSAPP, whatsappLink } from '../lib/pay'
import { CANCEL_REASONS, DEFAULT_NOTIF, FAQ, PAUSES, RULES, birthToInput, formatBirthInput, formatPhone, medicalStatus, medicalUntil, parseBirth, validMedicalDate, validPhone } from '../lib/profile'
import type { NotifPrefs, PlanId } from '../lib/types'
import { useStore } from '../store/AppStore'

export type SheetId = 'data' | 'medical' | 'password' | 'notif' | 'rules' | 'faq' | 'plan' | 'pause' | 'cancel' | 'delete'

export function ProfileSheets({ open, onClose }: { open: SheetId | null; onClose: () => void }) {
  const titles: Record<SheetId, string> = { data: 'Mis datos', medical: 'Apto físico', password: 'Contraseña', notif: 'Notificaciones', rules: 'Reglamento', faq: 'Preguntas frecuentes', plan: 'Cambiar de plan', pause: 'Pausar membresía', cancel: 'Dar de baja', delete: 'Borrar cuenta' }
  return (
    <Sheet open={!!open} onClose={onClose} label={open ? titles[open] : 'Perfil'}>
      <div className="max-h-[80vh] overflow-y-auto pb-1 [scrollbar-width:none]">
        {open && <h2 className="display mb-3 text-[34px]">{titles[open]}</h2>}
        {open === 'data' && <DataForm onDone={onClose} />}
        {open === 'medical' && <Medical onDone={onClose} />}
        {open === 'password' && <Password onDone={onClose} />}
        {open === 'notif' && <Notif />}
        {open === 'rules' && <Rules />}
        {open === 'faq' && <Faq />}
        {open === 'plan' && <PlanPicker onDone={onClose} />}
        {open === 'pause' && <Pause onDone={onClose} />}
        {open === 'cancel' && <Cancel onDone={onClose} />}
        {open === 'delete' && <Delete />}
      </div>
    </Sheet>
  )
}

/* ---------- datos ---------- */

function DataForm({ onDone }: { onDone: () => void }) {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const [v, setV] = useState({
    name: user?.name ?? '',
    phone: formatPhone(user?.phone ?? ''),
    birth: birthToInput(user?.birth),
    eName: user?.emergency?.name ?? '',
    ePhone: formatPhone(user?.emergency?.phone ?? ''),
  })
  const [err, setErr] = useState<Record<string, string>>({})
  if (!user) return null
  const set = (k: keyof typeof v, x: string) => (setV((o) => ({ ...o, [k]: x })), setErr(({ [k]: _d, ...r }) => r))
  const save = () => {
    const e: Record<string, string> = {}
    if (v.name.trim().length < 2) e.name = 'Poné tu nombre'
    if (v.phone && !validPhone(v.phone)) e.phone = 'Con código de área, ej. 11 5555 0142'
    const birth = v.birth ? parseBirth(v.birth) : null
    if (v.birth && !birth) e.birth = 'Fecha inválida (DD/MM/AAAA)'
    if (v.ePhone && !validPhone(v.ePhone)) e.ePhone = 'Revisá el número'
    if (v.ePhone && !v.eName.trim()) e.eName = '¿A quién llamamos?'
    setErr(e)
    if (Object.keys(e).length) return haptic([20, 30, 20])
    dispatch({
      type: 'profile/update',
      patch: {
        name: v.name.trim(),
        phone: v.phone.replace(/\D/g, '') || undefined,
        birth: birth ?? undefined,
        emergency: v.eName.trim() ? { name: v.eName.trim(), phone: v.ePhone.replace(/\D/g, '') } : undefined,
      },
    })
    toast('Datos guardados')
    onDone()
  }
  return (
    <div className="space-y-2.5">
      <TextField label="Nombre" value={v.name} onChange={(x) => set('name', x)} error={err.name} autoComplete="given-name" />
      <TextField label="Celular" value={v.phone} onChange={(x) => set('phone', formatPhone(x))} error={err.phone} inputMode="tel" autoComplete="tel-national" />
      <TextField label="Nacimiento (DD/MM/AAAA)" value={v.birth} onChange={(x) => set('birth', formatBirthInput(x))} error={err.birth} inputMode="numeric" autoComplete="bday" />
      <p className="cap mt-4 ml-1">Contacto de emergencia</p>
      <TextField label="Nombre (ej. Mamá, Juan)" value={v.eName} onChange={(x) => set('eName', x)} error={err.eName} />
      <TextField label="Su celular" value={v.ePhone} onChange={(x) => set('ePhone', formatPhone(x))} error={err.ePhone} inputMode="tel" />
      <p className="cap ml-1">Solo lo usa el gym si te pasa algo entrenando.</p>
      <CTA onClick={save} className="mt-2">
        <span>Guardar</span>
        <Check size={20} />
      </CTA>
    </div>
  )
}

/* ---------- apto físico ---------- */

function Medical({ onDone }: { onDone: () => void }) {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [date, setDate] = useState('')
  const [err, setErr] = useState('')
  if (!user) return null
  const st = medicalStatus(user.medical)
  const save = () => {
    const iso = validMedicalDate(date)
    if (!file) return setErr('Subí el certificado')
    if (!iso) return setErr('Tiene que ser una fecha de este último año')
    dispatch({ type: 'profile/update', patch: { medical: { file: file.name, until: medicalUntil(iso) } } })
    toast('Apto físico cargado')
    onDone()
  }
  const tone = { none: 'bg-[#FFF1D6] text-[#9A5B00]', soon: 'bg-[#FFF1D6] text-[#9A5B00]', expired: 'bg-[#FFE4DD] text-coral', ok: 'bg-[#DCF7E6] text-go' }[st.kind]
  return (
    <div>
      <div className={cn('rounded-[20px] p-4', tone)}>
        <b className="block text-[16px]">
          {st.kind === 'none' ? 'Todavía no lo cargaste' : st.kind === 'expired' ? `Venció hace ${st.days} días` : st.kind === 'soon' ? `Vence en ${st.days} días` : 'Vigente'}
        </b>
        <span className="text-[13.5px] opacity-85">
          {user.medical ? `${user.medical.file} · vale hasta el ${fmtLongDate(user.medical.until)}` : 'Lo pide la ley para entrenar. Lo firma cualquier médico clínico y dura 1 año.'}
        </span>
      </div>
      <p className="mt-4 mb-2 ml-1 text-[15px] font-bold">{user.medical ? 'Cargar uno nuevo' : 'Cargalo'}</p>
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => (setFile(e.target.files?.[0] ?? null), setErr(''))} />
      <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => input.current?.click()} className={cn('flex w-full items-center gap-3 rounded-[20px] border-2 border-dashed p-3.5 text-left', file ? 'border-go bg-white' : 'border-line bg-white/60')}>
        <span className={cn('grid size-11 place-items-center rounded-[14px]', file ? 'bg-go text-white' : 'bg-sky text-blue')}>{file ? <Check size={20} /> : <Upload size={20} />}</span>
        <span className="min-w-0 flex-1">
          <b className="block truncate text-[14.5px]">{file ? file.name : 'Subir foto o PDF del certificado'}</b>
          <span className="cap">{file ? 'Tocá para cambiarlo' : 'Que se lea la firma y la fecha'}</span>
        </span>
      </motion.button>
      <div className="mt-2.5">
        <TextField label="Fecha del certificado (DD/MM/AAAA)" value={date} onChange={(x) => (setDate(formatBirthInput(x)), setErr(''))} inputMode="numeric" error={err} />
      </div>
      <p className="cap mt-2 ml-1">Te avisamos 30 días antes de que venza.</p>
      <CTA onClick={save} className="mt-3">
        <span>Guardar apto</span>
        <Check size={20} />
      </CTA>
    </div>
  )
}

/* ---------- contraseña ---------- */

function Password({ onDone }: { onDone: () => void }) {
  const { user } = useStore()
  const toast = useToast()
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [rep, setRep] = useState('')
  const [err, setErr] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  if (!user) return null
  const strength = passwordStrength(next)
  const save = async () => {
    const e: Record<string, string> = {}
    if (!cur) e.cur = 'Poné tu contraseña actual'
    if (next.length < 8) e.next = 'Mínimo 8 caracteres'
    else if (next === cur) e.next = 'Tiene que ser distinta a la actual'
    if (rep !== next) e.rep = 'No coinciden'
    setErr(e)
    if (Object.keys(e).length) return haptic([20, 30, 20])
    setBusy(true)
    try {
      await api.password(cur, next)
      toast('Contraseña cambiada')
      onDone()
    } catch (err) {
      setErr(err instanceof ApiError && err.code === 'bad_credentials' ? { cur: 'No es tu contraseña actual' } : { next: errorText(err) })
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2.5">
      <TextField label="Contraseña actual" type="password" value={cur} onChange={(x) => (setCur(x), setErr({}))} error={err.cur} autoComplete="current-password" />
      <TextField label="Nueva contraseña" type="password" value={next} onChange={(x) => (setNext(x), setErr({}))} error={err.next} autoComplete="new-password" />
      {next && (
        <div className="flex items-center gap-2 px-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-1.5 flex-1 rounded-full bg-line">
              <motion.span className="block h-full rounded-full" animate={{ width: i < strength ? '100%' : '0%', backgroundColor: ['#FF5B3A', '#FFB020', '#13854A'][Math.max(0, strength - 1)] }} />
            </span>
          ))}
          <span className="cap w-12 text-right">{['Débil', 'Débil', 'Buena', 'Fuerte'][strength]}</span>
        </div>
      )}
      <TextField label="Repetila" type="password" value={rep} onChange={(x) => (setRep(x), setErr({}))} error={err.rep} autoComplete="new-password" />
      <CTA onClick={save} disabled={busy} className="mt-2">
        <span>Cambiar contraseña</span>
        <Check size={20} />
      </CTA>
    </div>
  )
}

/* ---------- notificaciones ---------- */

function Notif() {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'denied')
  if (!user) return null
  const n: NotifPrefs = { ...DEFAULT_NOTIF, ...user.notif }
  const set = (patch: Partial<NotifPrefs>) => dispatch({ type: 'profile/update', patch: { notif: { ...n, ...patch } } })
  const test = async () => {
    if (typeof Notification === 'undefined') return toast('Este navegador no tiene avisos')
    const p = perm === 'granted' ? perm : await Notification.requestPermission().catch(() => 'denied' as const)
    setPerm(p)
    if (p !== 'granted') return toast('Activá los avisos en los ajustes del navegador')
    const body = `Tu cuota vence en ${n.feeDays} ${n.feeDays === 1 ? 'día' : 'días'}. Pagala desde la app 💪`
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined)
    if (reg) await reg.showNotification('Fierro Gym', { body, icon: '/icon-192.png', badge: '/icon-192.png' })
    else new Notification('Fierro Gym', { body, icon: '/icon-192.png' })
  }
  const Row = ({ title, sub, on, k, children }: { title: string; sub: string; on: boolean; k: 'fee' | 'classes' | 'news'; children?: ReactNode }) => (
    <div className="border-line px-4 py-3.5 [&+&]:border-t">
      <div className="flex items-center gap-3">
        <span className="flex-1">
          <b className="block text-[15px]">{title}</b>
          <span className="cap">{sub}</span>
        </span>
        <Switch on={on} onChange={(v) => set({ [k]: v })} label={title} />
      </div>
      <AnimatePresence initial={false}>
        {on && children && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
  return (
    <div>
      {perm !== 'granted' && (
        <button type="button" onClick={test} className="mb-3 flex w-full items-center gap-3 rounded-[20px] bg-sun p-3.5 text-left">
          <span className="text-[22px]">🔔</span>
          <span className="flex-1 text-[14px]">
            <b className="block">Permitir avisos en este celu</b>
            Si no, no te llegan aunque estén prendidos.
          </span>
          <Chevron size={18} />
        </button>
      )}
      <div className="overflow-hidden rounded-[22px] bg-white">
        <Row title="Cuota" sub="Antes de que venza" on={n.fee} k="fee">
          <Segmented<string> value={String(n.feeDays)} onChange={(v) => set({ feeDays: Number(v) as 1 | 3 | 7 })} options={[{ value: '1', label: '1 día antes' }, { value: '3', label: '3 días' }, { value: '7', label: '1 semana' }]} />
        </Row>
        <Row title="Clases" sub="Recordatorio de lo que reservaste" on={n.classes} k="classes">
          <Segmented<string> value={String(n.classMins)} onChange={(v) => set({ classMins: Number(v) as 30 | 60 | 120 })} options={[{ value: '30', label: '30 min' }, { value: '60', label: '1 hora' }, { value: '120', label: '2 horas' }]} />
        </Row>
        <Row title="Novedades del gym" sub="Horarios especiales, clases nuevas, promos" on={n.news} k="news" />
      </div>
      <div className="mt-2.5 flex items-center gap-3 rounded-[22px] bg-white px-4 py-3.5">
        <span className="flex-1">
          <b className="block text-[15px]">No molestar de noche</b>
          <span className="cap">Nada entre las 22 y las 8</span>
        </span>
        <Switch on={n.quiet} onChange={(v) => set({ quiet: v })} label="No molestar de noche" />
      </div>
      {perm === 'granted' && (
        <button type="button" onClick={test} className="mt-3 h-12 w-full rounded-[16px] border-2 border-ink font-bold">
          Probar un aviso
        </button>
      )}
    </div>
  )
}

/* ---------- ayuda ---------- */

function Rules() {
  return (
    <ol className="space-y-2">
      {RULES.map((r, i) => (
        <motion.li key={r.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03 } }} className="flex gap-3 rounded-[18px] bg-white p-3.5">
          <span className="display w-6 shrink-0 text-[24px] text-blue">{i + 1}</span>
          <span>
            <b className="block text-[15px]">{r.title}</b>
            <span className="text-[13.5px] text-mute">{r.text}</span>
          </span>
        </motion.li>
      ))}
    </ol>
  )
}

function Faq() {
  const { user } = useStore()
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div>
      <div className="overflow-hidden rounded-[22px] bg-white">
        {FAQ.map((f, i) => (
          <div key={f.q} className="border-line [&+&]:border-t">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
              <b className="flex-1 text-[15px]">{f.q}</b>
              <motion.span animate={{ rotate: open === i ? 90 : 0 }}>
                <Chevron size={18} />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-4 text-[14px] text-mute">
                  <span className="block pb-3.5">{f.a}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      <p className="mt-4 mb-2 ml-1 text-[15px] font-bold">¿No está tu pregunta?</p>
      <WhatsappButton text={`Hola! Soy ${user?.name ?? ''}${user ? ` (socio #${memberNo(user.id)})` : ''}. Tengo una consulta:`} />
    </div>
  )
}

export function WhatsappButton({ text }: { text: string }) {
  return (
    <a href={whatsappLink(text, GYM_WHATSAPP)} target="_blank" rel="noreferrer" className="flex h-[54px] items-center justify-center gap-2 rounded-[18px] bg-[#25D366] font-bold text-white">
      <Whatsapp size={22} />
      Hablar con el gym
    </a>
  )
}

/* ---------- plan ---------- */

function PlanPicker({ onDone }: { onDone: () => void }) {
  const { user, dispatch } = useStore()
  const toast = useToast()
  const [pick, setPick] = useState<PlanId>(user?.planId ?? 'free')
  if (!user) return null
  const cur = planOf(user.planId)
  const next = planOf(pick)
  const diff = next.price - cur.price
  return (
    <div>
      <div className="space-y-2" role="radiogroup" aria-label="Planes">
        {PLANS.map((p) => {
          const on = p.id === pick
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => setPick(p.id)} className={cn('relative flex w-full items-center gap-3 rounded-[20px] border-2 px-4 py-3.5 text-left transition-colors', on ? 'border-blue bg-sky' : 'border-transparent bg-white')}>
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', on ? 'border-blue' : 'border-line')}>{on && <motion.span layoutId="plan-radio" className="size-3 rounded-full bg-blue" />}</span>
              <span className="flex-1">
                <b className="flex items-center gap-2 text-[15.5px]">
                  {p.name}
                  {p.id === user.planId && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-white">Actual</span>}
                </b>
                <span className="cap">{p.desc}</span>
              </span>
              <b>{money(p.price)}</b>
            </button>
          )
        })}
      </div>
      <AnimatePresence>
        {pick !== user.planId && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <span className="mt-3 block rounded-[16px] bg-white p-3 text-[14px]">
              Desde tu próxima cuota ({fmtDate(user.dueAt)}) pagás <b>{money(next.price)}</b>, {diff > 0 ? `${money(diff)} más` : `${money(-diff)} menos`} por mes. Hasta ahí seguís con {cur.name}.
            </span>
          </motion.p>
        )}
      </AnimatePresence>
      <CTA
        disabled={pick === user.planId}
        onClick={() => {
          dispatch({ type: 'plan/set', planId: pick })
          toast(`Listo: pasás a ${next.name} desde la próxima cuota`)
          onDone()
        }}
        className="mt-3"
      >
        <span>{pick === user.planId ? 'Elegí otro plan' : `Cambiar a ${next.name}`}</span>
        <span aria-hidden>→</span>
      </CTA>
    </div>
  )
}

/* ---------- pausa ---------- */

function Steps({ n, total }: { n: number; total: number }) {
  return (
    <div className="mb-3 flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
          <motion.span className="block h-full bg-blue" animate={{ width: i <= n ? '100%' : '0%' }} />
        </span>
      ))}
    </div>
  )
}

function DoneMark({ title, sub, onDone }: { title: string; sub: string; onDone: () => void }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} className="grid size-20 place-items-center rounded-full bg-go text-white">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.4 }} />
        </svg>
      </motion.span>
      <b className="display mt-4 text-[32px]">{title}</b>
      <p className="mt-1 max-w-[300px] text-[14.5px] text-mute">{sub}</p>
      <button type="button" onClick={onDone} className="mt-5 h-12 rounded-[16px] bg-ink px-8 font-bold text-white">
        Listo
      </button>
    </div>
  )
}

function Pause({ onDone }: { onDone: () => void }) {
  const { user, dispatch } = useStore()
  const [step, setStep] = useState(0)
  const [days, setDays] = useState<number>(30)
  if (!user) return null
  const from = startOfDay(Date.now())
  const until = from + days * DAY
  if (step === 2) return <DoneMark title="Pausada" sub={`Volvés el ${fmtDate(until)}. Tu cuota ahora vence el ${fmtDate(user.dueAt)}.`} onDone={onDone} />
  return (
    <div>
      <Steps n={step} total={2} />
      {step === 0 ? (
        <>
          <p className="mb-3 text-[14.5px] text-mute">Si te vas de viaje o te lesionaste, pausás y no perdés los días que pagaste.</p>
          <div className="grid grid-cols-3 gap-2">
            {PAUSES.map((p) => (
              <motion.button key={p.days} type="button" whileTap={{ scale: 0.96 }} onClick={() => setDays(p.days)} className={cn('rounded-[18px] border-2 py-4 text-center', days === p.days ? 'border-blue bg-sky' : 'border-transparent bg-white')}>
                <b className="display block text-[30px]">{p.days === 14 ? 2 : p.days / 30}</b>
                <span className="cap">{p.days === 14 ? 'semanas' : p.days === 30 ? 'mes' : 'meses'}</span>
              </motion.button>
            ))}
          </div>
          <CTA onClick={() => setStep(1)} className="mt-4">
            <span>Seguir</span>
            <span aria-hidden>→</span>
          </CTA>
        </>
      ) : (
        <>
          <div className="overflow-hidden rounded-[22px] bg-white">
            <Line k="Desde" v="Hoy" />
            <Line k="Volvés" v={fmtDate(until)} />
            <Line k="Tu cuota vence" v={<>
              <span className="mr-1.5 text-mute line-through">{fmtDate(user.dueAt)}</span>
              {fmtDate(user.dueAt + days * DAY)}
            </>} />
          </div>
          <ul className="mt-3 space-y-1.5 text-[13.5px] text-mute">
            <li>• Mientras esté pausada, el QR no abre la puerta.</li>
            <li>• Si volvés antes, te devolvemos los días que no usaste.</li>
            <li>• Podés pausar hasta 2 meses por año.</li>
          </ul>
          <CTA
            tone="ink"
            onClick={() => {
              dispatch({ type: 'member/pause', now: Date.now(), days })
              setStep(2)
            }}
            className="mt-4"
          >
            <span>Pausar {PAUSES.find((p) => p.days === days)?.label}</span>
            <span aria-hidden>→</span>
          </CTA>
        </>
      )}
    </div>
  )
}

function Line({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-line px-4 py-3 text-[14.5px] [&+&]:border-t">
      <span className="text-mute">{k}</span>
      <b>{v}</b>
    </div>
  )
}

/* ---------- baja ---------- */

function Cancel({ onDone }: { onDone: () => void }) {
  const { user, dispatch } = useStore()
  const [step, setStep] = useState(0)
  const [reason, setReason] = useState('')
  const [ok, setOk] = useState(false)
  const [sheet, setSheet] = useState<'pause' | 'plan' | null>(null)
  if (!user) return null
  if (sheet === 'pause') return <Pause onDone={onDone} />
  if (sheet === 'plan') return <PlanPicker onDone={onDone} />
  if (step === 3) return <DoneMark title="Te vamos a extrañar" sub={`Seguís entrando hasta el ${fmtDate(user.dueAt)}. No te cobramos más. Si volvés, reactivás con un toque.`} onDone={onDone} />
  const cheapest = [...PLANS].sort((a, b) => a.price - b.price)[0]!
  return (
    <div>
      <Steps n={step} total={3} />
      {step === 0 && (
        <>
          <p className="mb-3 text-[14.5px] text-mute">¿Por qué te vas? Nos ayuda a mejorar.</p>
          <div className="space-y-2">
            {CANCEL_REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className={cn('flex w-full items-center gap-3 rounded-[18px] border-2 px-4 py-3 text-left', reason === r ? 'border-blue bg-sky' : 'border-transparent bg-white')}>
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', reason === r ? 'border-blue' : 'border-line')}>{reason === r && <motion.span layoutId="reason" className="size-3 rounded-full bg-blue" />}</span>
                <b className="text-[15px]">{r}</b>
              </button>
            ))}
          </div>
          <CTA disabled={!reason} onClick={() => setStep(1)} className="mt-4">
            <span>Seguir</span>
            <span aria-hidden>→</span>
          </CTA>
        </>
      )}
      {step === 1 && (
        <>
          <div className="rounded-[22px] bg-sun p-4 text-ink">
            <b className="display block text-[28px]">¿Y si en vez de irte…?</b>
            <p className="mt-1 text-[14px]">
              {reason === 'Me queda caro' && user.planId !== cheapest.id
                ? `Pasate a ${cheapest.name}: ${money(cheapest.price)} por mes.`
                : reason === 'Estoy lesionado/a' || reason === 'Me mudo'
                  ? 'Pausá hasta 2 meses sin perder lo que pagaste.'
                  : 'Pausá un tiempo y volvés cuando puedas, sin perder lo que pagaste.'}
            </p>
            <button type="button" onClick={() => setSheet(reason === 'Me queda caro' && user.planId !== cheapest.id ? 'plan' : 'pause')} className="mt-3 h-11 w-full rounded-[14px] bg-ink font-bold text-white">
              {reason === 'Me queda caro' && user.planId !== cheapest.id ? `Ver ${cheapest.name}` : 'Pausar en vez de irme'}
            </button>
          </div>
          <button type="button" onClick={() => setStep(2)} className="mt-3 h-12 w-full rounded-[16px] font-bold text-mute">
            No, quiero darme de baja
          </button>
        </>
      )}
      {step === 2 && (
        <>
          <div className="overflow-hidden rounded-[22px] bg-white">
            <Line k="Seguís entrando hasta" v={fmtDate(user.dueAt)} />
            <Line k="Próximos cobros" v="Ninguno" />
            <Line k="Tus visitas y pagos" v="Quedan guardados" />
          </div>
          <label className="mt-3 flex items-start gap-3 rounded-[18px] bg-white p-3.5 text-[14px]">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 size-5 accent-coral" />
            Entiendo que desde el {fmtDate(user.dueAt)} el QR deja de abrir la puerta.
          </label>
          <CTA
            tone="coral"
            disabled={!ok}
            onClick={() => {
              dispatch({ type: 'member/cancel', now: Date.now(), reason })
              setStep(3)
            }}
            className="mt-4"
          >
            <span>Dar de baja</span>
            <span aria-hidden>→</span>
          </CTA>
        </>
      )}
    </div>
  )
}

/* ---------- borrar cuenta ---------- */

function Delete() {
  const { user, signOut } = useStore()
  const toast = useToast()
  const [pass, setPass] = useState('')
  const [word, setWord] = useState('')
  const [err, setErr] = useState('')
  if (!user) return null
  const go = async () => {
    try {
      await api.deleteMe(pass)
      signOut()
      toast('Cuenta borrada')
    } catch (err) {
      setErr(err instanceof ApiError && err.code === 'bad_credentials' ? 'Contraseña incorrecta' : errorText(err))
    }
  }
  return (
    <div>
      <div className="rounded-[20px] bg-[#FFE4DD] p-4 text-[14px]">
        <b className="block text-[16px] text-coral">Esto no se puede deshacer</b>
        Se borran tus datos, visitas, pagos y reservas de este celu. Si tenés la cuota paga, perdés los días que quedan.
      </div>
      <div className="mt-3 space-y-2.5">
        <TextField label="Tu contraseña" type="password" value={pass} onChange={(x) => (setPass(x), setErr(''))} error={err} autoComplete="current-password" />
        <TextField label='Escribí "BORRAR"' value={word} onChange={(x) => setWord(x.toUpperCase())} />
      </div>
      <CTA tone="coral" disabled={word !== 'BORRAR' || !pass} onClick={go} className="mt-4">
        <span>Borrar mi cuenta para siempre</span>
      </CTA>
    </div>
  )
}
