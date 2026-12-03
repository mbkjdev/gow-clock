import { useEffect, useRef, useState } from 'react'
import type { Screen } from '../types'
import { formatHours, initials } from '../lib/format'
import { LOCALES, useI18n, type Locale } from '../i18n'
import './NavBar.css'

const SCREENS: Screen[] = ['log', 'reports', 'manage']

export type ThemeChoice = 'light' | 'dark' | 'system'

interface Props {
  active: Screen
  onNavigate: (s: Screen) => void
  monthTotal: number
  userName: string
  theme: ThemeChoice
  onThemeChange: (t: ThemeChoice) => void
  locale: Locale
  onLocaleChange: (l: Locale) => void
  onSignOut: () => void
}

export function NavBar({
  active,
  onNavigate,
  monthTotal,
  userName,
  theme,
  onThemeChange,
  locale,
  onLocaleChange,
  onSignOut,
}: Props) {
  const { t } = useI18n()
  const themeLabel = { light: t.nav.themeLight, dark: t.nav.themeDark, system: t.nav.themeSystem }
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = (ev: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(ev.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <span className="navbar__wordmark mono">hours</span>

        <nav className="navbar__nav" aria-label={t.nav.main}>
          {SCREENS.map((s) => (
            <button
              key={s}
              className={`navbar__item${active === s ? ' navbar__item--active' : ''}`}
              onClick={() => onNavigate(s)}
            >
              {t.nav[s]}
            </button>
          ))}
        </nav>

        <div className="navbar__right">
          <span className="navbar__total mono" title={t.nav.loggedThisMonth}>
            {formatHours(monthTotal)} h
          </span>
          <div className="navbar__menu-wrap" ref={menuRef}>
            <button className="navbar__avatar" onClick={() => setMenuOpen((o) => !o)} aria-label={t.nav.accountMenu}>
              {initials(userName) || '?'}
            </button>
            {menuOpen && (
              <div className="navbar__menu card">
                <div className="navbar__menu-label">{t.nav.theme}</div>
                <div className="navbar__menu-themes">
                  {(['light', 'dark', 'system'] as const).map((choice) => (
                    <button
                      key={choice}
                      className={`navbar__menu-theme${theme === choice ? ' navbar__menu-theme--active' : ''}`}
                      onClick={() => onThemeChange(choice)}
                    >
                      {themeLabel[choice]}
                    </button>
                  ))}
                </div>
                <div className="navbar__menu-label">{t.nav.language}</div>
                <div className="navbar__menu-themes">
                  {LOCALES.map((l) => (
                    <button
                      key={l.id}
                      lang={l.id}
                      className={`navbar__menu-theme${locale === l.id ? ' navbar__menu-theme--active' : ''}`}
                      onClick={() => onLocaleChange(l.id)}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
                <button
                  className="navbar__menu-signout"
                  onClick={() => {
                    setMenuOpen(false)
                    onSignOut()
                  }}
                >
                  {t.nav.signOut}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
