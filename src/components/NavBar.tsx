import { useEffect, useRef, useState } from 'react'
import type { Screen } from '../types'
import { formatHours, initials } from '../lib/format'
import './NavBar.css'

const SCREENS: { id: Screen; label: string }[] = [
  { id: 'log', label: 'Log' },
  { id: 'reports', label: 'Reports' },
  { id: 'manage', label: 'Manage' },
]

export type ThemeChoice = 'light' | 'dark' | 'system'

interface Props {
  active: Screen
  onNavigate: (s: Screen) => void
  monthTotal: number
  userName: string
  theme: ThemeChoice
  onThemeChange: (t: ThemeChoice) => void
  onSignOut: () => void
}

export function NavBar({ active, onNavigate, monthTotal, userName, theme, onThemeChange, onSignOut }: Props) {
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
      <span className="navbar__wordmark mono">hours</span>

      <nav className="navbar__nav" aria-label="Main">
        {SCREENS.map((s) => (
          <button
            key={s.id}
            className={`navbar__item${active === s.id ? ' navbar__item--active' : ''}`}
            onClick={() => onNavigate(s.id)}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <div className="navbar__right">
        <span className="navbar__total mono" title="Logged this month">
          {formatHours(monthTotal)} h
        </span>
        <div className="navbar__menu-wrap" ref={menuRef}>
          <button className="navbar__avatar" onClick={() => setMenuOpen((o) => !o)} aria-label="Account menu">
            {initials(userName) || '?'}
          </button>
          {menuOpen && (
            <div className="navbar__menu card">
              <div className="navbar__menu-label">Theme</div>
              <div className="navbar__menu-themes">
                {(['light', 'dark', 'system'] as const).map((t) => (
                  <button
                    key={t}
                    className={`navbar__menu-theme${theme === t ? ' navbar__menu-theme--active' : ''}`}
                    onClick={() => onThemeChange(t)}
                  >
                    {t[0].toUpperCase() + t.slice(1)}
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
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
