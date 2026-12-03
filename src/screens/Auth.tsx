import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { LOCALES, useI18n } from '../i18n'
import './Auth.css'

export function Auth() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { t, locale, setLocale } = useI18n()

  // Supabase returns English messages; map the common codes to our copy.
  const authError = (err: { code?: string; message: string }) =>
    (err.code && t.auth.errors[err.code]) || t.auth.errors.generic

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(authError(error))
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      })
      if (error) setError(authError(error))
      else if (!data.session) setNotice(t.auth.checkEmail)
    }
    setBusy(false)
  }

  return (
    <div className="auth">
      <form className="auth__form" onSubmit={submit}>
        <div className="auth__brand">
          <span className="auth__wordmark mono">hours</span>
          <span className="auth__sub">{t.auth.tagline}</span>
        </div>

        <div className="auth__fields">
          {mode === 'signup' && (
            <label className="auth__field">
              <span className="field-label">{t.auth.name}</span>
              <input className="input auth__input" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label className="auth__field">
            <span className="field-label">{t.auth.email}</span>
            <input
              className="input auth__input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="auth__field">
            <span className="field-label">{t.auth.password}</span>
            <input
              className="input auth__input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </label>
        </div>

        {error && <p className="auth__error">{error}</p>}
        {notice && <p className="auth__notice">{notice}</p>}

        <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
          {mode === 'signin' ? t.auth.signIn : t.auth.createAccount}
        </button>

        <button
          type="button"
          className="auth__switch"
          onClick={() => {
            setMode((m) => (m === 'signin' ? 'signup' : 'signin'))
            setError(null)
            setNotice(null)
          }}
        >
          {mode === 'signin' ? t.auth.toSignUp : t.auth.toSignIn}
        </button>

        <div className="auth__langs">
          {LOCALES.map((l) => (
            <button
              key={l.id}
              type="button"
              lang={l.id}
              className={`auth__switch${locale === l.id ? ' auth__lang--active' : ''}`}
              onClick={() => setLocale(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </form>
    </div>
  )
}
