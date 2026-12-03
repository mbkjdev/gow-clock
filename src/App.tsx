import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import { useStore } from './lib/store'
import { thisMonthBounds } from './lib/dates'
import type { Screen } from './types'
import { NavBar, type ThemeChoice } from './components/NavBar'
import { Auth } from './screens/Auth'
import { Log } from './screens/Log'
import { Reports } from './screens/Reports'
import { Manage } from './screens/Manage'
import { useI18n } from './i18n'
import './App.css'

function applyTheme(choice: ThemeChoice) {
  const dark =
    choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  if (dark) document.documentElement.dataset.theme = 'dark'
  else delete document.documentElement.dataset.theme
}

function readTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem('hours.theme')
    if (t === 'light' || t === 'dark') return t
  } catch {
    // storage unavailable
  }
  return 'system'
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [screen, setScreen] = useState<Screen>('log')
  const [theme, setTheme] = useState<ThemeChoice>(readTheme)
  const { t, locale, setLocale } = useI18n()

  useEffect(() => {
    applyTheme(theme)
    try {
      if (theme === 'system') localStorage.removeItem('hours.theme')
      else localStorage.setItem('hours.theme', theme)
    } catch {
      // storage unavailable
    }
    if (theme !== 'system') return
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const listener = () => applyTheme('system')
    mq.addEventListener('change', listener)
    return () => mq.removeEventListener('change', listener)
  }, [theme])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id ?? null
  const store = useStore(userId)

  const monthTotal = useMemo(() => {
    const { from, to } = thisMonthBounds()
    return store.entries.filter((e) => e.date >= from && e.date <= to).reduce((s, e) => s + e.hours, 0)
  }, [store.entries])

  if (!isConfigured) {
    return (
      <div className="app-notice">
        <div className="card app-notice__card">
          <span className="app-notice__title mono">hours</span>
          <p>
            Supabase is not configured yet. Copy <code>.env.example</code> to <code>.env</code>, fill in{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> from your Supabase project, run the
            SQL in <code>supabase/migrations/</code>, and restart the dev server.
          </p>
        </div>
      </div>
    )
  }

  if (!authReady) return null
  if (!session) return <Auth />

  const userName =
    (session.user.user_metadata?.name as string | undefined) || session.user.email || 'Me'

  return (
    <div className="app">
      <NavBar
        active={screen}
        onNavigate={setScreen}
        monthTotal={monthTotal}
        userName={userName}
        theme={theme}
        onThemeChange={setTheme}
        locale={locale}
        onLocaleChange={setLocale}
        onSignOut={() => supabase.auth.signOut()}
      />
      <main className="app__main">
        {store.error && <div className="app__error">{store.error}</div>}
        {store.loading ? (
          <div className="app__loading mono">{t.common.loading}</div>
        ) : screen === 'log' ? (
          <Log store={store} onNavigate={setScreen} />
        ) : screen === 'reports' ? (
          <Reports store={store} />
        ) : (
          <Manage store={store} />
        )}
      </main>
    </div>
  )
}
