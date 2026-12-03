import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { en, type Messages } from './en'
import { es } from './es'

export type Locale = 'en' | 'es'
export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
]

const MESSAGES: Record<Locale, Messages> = { en, es }
/** BCP 47 tags handed to Intl for dates and numbers. */
const INTL_TAG: Record<Locale, string> = { en: 'en-US', es: 'es-419' }
const STORAGE_KEY = 'hours.lang'

function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'es') return saved
  } catch {
    // storage unavailable
  }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const l of langs) {
    const base = l.toLowerCase().split('-')[0]
    if (base === 'es') return 'es'
    if (base === 'en') return 'en'
  }
  return 'en'
}

// Module-level copy so plain helpers (dates.ts, format.ts, csv.ts) can format
// without threading the locale through every call. The provider keeps it in sync.
let current: Locale = detectLocale()
document.documentElement.lang = current

export function getLocale(): Locale {
  return current
}
export function intlTag(): string {
  return INTL_TAG[current]
}
export function messages(): Messages {
  return MESSAGES[current]
}

interface I18n {
  locale: Locale
  t: Messages
  setLocale: (l: Locale) => void
}

const I18nContext = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(current)

  const setLocale = useCallback((l: Locale) => {
    current = l
    document.documentElement.lang = l
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      // storage unavailable
    }
    setLocaleState(l)
  }, [])

  const value = useMemo(() => ({ locale, t: MESSAGES[locale], setLocale }), [locale, setLocale])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>')
  return ctx
}
