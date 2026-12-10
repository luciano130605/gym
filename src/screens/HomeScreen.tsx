import { motion } from 'motion/react'
import { useState } from 'react'
import { HeaderHours, MonthHeat, News, Referral } from '../components/HomeCards'
import { Bolt, Chevron } from '../components/Icons'
import { PassCard } from '../components/PassCard'
import { PullToRefresh } from '../components/PullToRefresh'
import { Qr } from '../components/Qr'
import { useToast } from '../components/Toast'
import { cn } from '../lib/cn'
import { greeting } from '../lib/greet'
import { clock, isActive, memberNo, schedule } from '../lib/gym'
import { passToken } from '../lib/pass'
import { useTick } from '../hooks/useTick'
import type { TabId } from '../lib/types'
import { useStore } from '../store/AppStore'

export function HomeScreen({ go }: { go: (t: TabId) => void }) {
  const { user, now, refresh } = useStore()
  const toast = useToast()
  const [big, setBig] = useState(false)
  if (!user) return null
  const next = schedule(now).find((c) => user.bookings.includes(c.id))

  return (
    <PullToRefresh
      onRefresh={async () => {
        await refresh()
        toast('Actualizado')
      }}
    >
      <div className="px-[18px] pt-1.5">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-[34px] place-items-center rounded-[11px] bg-ink text-sun">
              <Bolt size={18} />
            </span>
            <b className="text-[17px] tracking-tight">Fierro Gym</b>
          </div>
          <div className="flex items-center gap-3">
            <HeaderHours now={now} />
            <button type="button" aria-label="Perfil" onClick={() => go('profile')} className="grid size-[34px] place-items-center rounded-full border-2 border-ink bg-sun text-[13px] font-bold">
              {user.name.slice(0, 2).toUpperCase()}
            </button>
          </div>
        </header>

        <h1 className="display mt-5 text-[58px]">
          {greeting(new Date(now).getHours())},
          <br />
          <span className="text-blue">{user.name}</span>
        </h1>

        <PassCard user={user} onFullscreen={() => setBig(true)} />


        {/* próxima clase */}
        <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => go('classes')} className="mt-3 flex w-full items-center gap-3.5 rounded-[26px] bg-white px-4 py-3.5 text-left">
          <span className="flex size-[54px] shrink-0 items-center justify-center rounded-[16px] bg-sun">
            <span className="display text-[20px]">{next ? clock(next.start) : '+'}</span>
          </span>
          <span className="flex-1">
            {next ? (
              <>
                <span className="cap block">Tu próxima clase · {new Date(next.start).toDateString() === new Date(now).toDateString() ? 'hoy' : new Date(next.start).toLocaleDateString('es-AR', { weekday: 'long' })}</span>
                <b className="block text-[16px]">
                  {next.name} con {next.coach}
                </b>
                <span className="cap block">
                  {next.room} · quedan {next.capacity - next.taken - 1} lugares
                </span>
              </>
            ) : (
              <>
                <b className="block text-[16px]">Reservá una clase</b>
                <span className="cap block">Funcional, spinning, yoga y cross</span>
              </>
            )}
          </span>
          <Chevron size={20} className="text-mute" />
        </motion.button>

        <MonthHeat user={user} now={now} />
        <News />
        <Referral user={user} />

        {big && <BigPass id={user.id} passKey={user.passKey ?? ''} name={user.name} active={isActive(user, now)} onClose={() => setBig(false)} />}
      </div>
    </PullToRefresh>
  )
}

/** QR a pantalla completa, para escanear en la puerta. */
function BigPass({ id, passKey, name, active, onClose }: { id: string; passKey: string; name: string; active: boolean; onClose: () => void }) {
  const t = useTick(1000) // el QR se renueva solo cada 30 s
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/85 px-6 backdrop-blur-sm sm:absolute" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <motion.div initial={{ scale: 0.8, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }} className="w-full max-w-[330px] rounded-[34px] bg-white p-6 text-center">
        <div className="display text-[30px]">{name}</div>
        <div className={cn('mt-1 text-[13.5px] font-semibold', active ? 'text-go' : 'text-coral')}>
          {active ? '● Cuota al día' : '● Cuota vencida'} · Socio #{memberNo(id)}
        </div>
        <div className="mx-auto mt-5 w-fit rounded-[22px] border-[3px] border-ink p-4">
          <Qr text={`fierro://pase/${passToken(id, passKey, t)}`} size={220} />
        </div>
        <p className="cap mt-4">Subí el brillo y acercalo al lector</p>
        <button type="button" onClick={onClose} className="mt-4 h-12 w-full rounded-[16px] bg-ink font-bold text-white">
          Listo
        </button>
      </motion.div>
    </motion.div>
  )
}
