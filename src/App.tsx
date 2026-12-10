import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { TabBar } from './components/TabBar'
import { ToastProvider } from './components/Toast'
import type { TabId } from './lib/types'
import { AuthScreen } from './screens/AuthScreen'
import { ClassesScreen } from './screens/ClassesScreen'
import { FeeScreen } from './screens/FeeScreen'
import { HomeScreen } from './screens/HomeScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import { AppStoreProvider, useStore } from './store/AppStore'

const ORDER: TabId[] = ['home', 'classes', 'fee', 'profile']

function Shell() {
  const { user } = useStore()
  // los atajos del ícono instalado abren directo una pestaña (?tab=classes)
  const [tab, setTab] = useState<TabId>(() => {
    const t = new URLSearchParams(location.search).get('tab') as TabId | null
    return t && ORDER.includes(t) ? t : 'home'
  })
  const [dir, setDir] = useState(1)
  const go = (t: TabId) => {
    setDir(ORDER.indexOf(t) >= ORDER.indexOf(tab) ? 1 : -1)
    setTab(t)
    document.getElementById('scroller')?.scrollTo({ top: 0 })
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-bone [--sb:env(safe-area-inset-bottom)] [--st:env(safe-area-inset-top)]">
      <AnimatePresence mode="wait" initial={false}>
        {!user ? (
          <motion.div key="auth" className="absolute inset-0 overflow-y-auto [scrollbar-width:none]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}>
            <AuthScreen />
          </motion.div>
        ) : (
          <motion.div key="app" className="absolute inset-0" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onAnimationStart={() => setTab('home')}>
            <div id="scroller" className="h-full overflow-x-clip overflow-y-auto pt-[calc(var(--st)+12px)] pb-[calc(var(--sb)+112px)] [scrollbar-width:none]">
              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                <motion.main
                  key={tab}
                  custom={dir}
                  variants={{ in: (d: number) => ({ opacity: 0, x: d * 28 }), show: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: d * -28 }) }}
                  initial="in"
                  animate="show"
                  exit="out"
                  transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  {tab === 'home' && <HomeScreen go={go} />}
                  {tab === 'classes' && <ClassesScreen />}
                  {tab === 'fee' && <FeeScreen />}
                  {tab === 'profile' && <ProfileScreen />}
                </motion.main>
              </AnimatePresence>
            </div>
            <TabBar tab={tab} onChange={go} />
          </motion.div>
        )}
      </AnimatePresence>
      <div id="overlay" className="pointer-events-none absolute inset-0 z-50 [&>*]:pointer-events-auto" />
    </div>
  )
}

/** En el celu ocupa toda la pantalla; en la compu se ve dentro de un marco de teléfono. */
export function App() {
  return (
    <div className="grid h-full place-items-center sm:p-6">
      <div className="relative h-full w-full overflow-hidden sm:h-[844px] sm:max-h-[calc(100vh-48px)] sm:w-[390px] sm:rounded-[48px] sm:shadow-[0_40px_100px_-30px_rgba(0,0,0,.45),0_0_0_10px_#0E0E10,0_0_0_11px_#2a2a2e]">
        <ToastProvider>
          <AppStoreProvider>
            <Shell />
          </AppStoreProvider>
        </ToastProvider>
      </div>
    </div>
  )
}
