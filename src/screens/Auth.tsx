import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { LOCALES, useI18n } from '../i18n'
import './Auth.css'

type Mode = 'signin' | 'signup' | 'forgot' | 'recovery'

interface Props {
  /** Opened from a password-reset link: the user has a session and must choose a new password. */
  recovery?: boolean
  onRecovered?: () => void
}

export function Auth({ recovery = false, onRecovered }: Props) {
  const [mode, setMode] = useState<Mode>(recovery ? 'recovery' : 'signin')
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

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(authError(error))
    } else if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      })
      if (error) setError(authError(error))
      // An already-registered email gets a fake success with no identities and no email sent.
      else if (data.user && data.user.identities?.length === 0) setError(t.auth.errors.user_already_exists)
      else if (!data.session) setNotice(t.auth.checkEmail)
    } else if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      // Same message whether or not the account exists.
      if (error) setError(authError(error))
      else setNotice(t.auth.resetSent)
    } else {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) setError(authError(error))
      else onRecovered?.()
    }
    setBusy(false)
  }

  const submitLabel = {
    signin: t.auth.signIn,
    signup: t.auth.createAccount,
    forgot: t.auth.sendResetLink,
    recovery: t.auth.saveNewPassword,
  }[mode]

  return (
    <div className="auth">
      <form className="auth__form" onSubmit={submit}>
        <div className="auth__brand">
          <span className="auth__wordmark mono">hours</span>
          <span className="auth__sub">
            {mode === 'forgot' ? t.auth.resetIntro : mode === 'recovery' ? t.auth.newPasswordIntro : t.auth.tagline}
          </span>
        </div>

        <div className="auth__fields">
          {mode === 'signup' && (
            <label className="auth__field">
              <span className="field-label">{t.auth.name}</span>
              <input className="input auth__input" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          {mode !== 'recovery' && (
            <label className="auth__field">
              <span className="field-label">{t.auth.email}</span>
              <input
                className="input auth__input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
          )}
          {mode !== 'forgot' && (
            <label className="auth__field">
              <span className="field-label">{mode === 'recovery' ? t.auth.newPassword : t.auth.password}</span>
              <input
                className="input auth__input"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </label>
          )}
        </div>

        {error && <p className="auth__error">{error}</p>}
        {notice && <p className="auth__notice">{notice}</p>}

        <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
          {submitLabel}
        </button>

        {mode !== 'recovery' && (
          <div className="auth__links">
            {mode === 'signin' && (
              <>
                <button type="button" className="auth__switch" onClick={() => switchMode('forgot')}>
                  {t.auth.forgotPassword}
                </button>
                <button type="button" className="auth__switch" onClick={() => switchMode('signup')}>
                  {t.auth.toSignUp}
                </button>
              </>
            )}
            {mode === 'signup' && (
              <button type="button" className="auth__switch" onClick={() => switchMode('signin')}>
                {t.auth.toSignIn}
              </button>
            )}
            {mode === 'forgot' && (
              <button type="button" className="auth__switch" onClick={() => switchMode('signin')}>
                {t.auth.backToSignIn}
              </button>
            )}
          </div>
        )}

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
