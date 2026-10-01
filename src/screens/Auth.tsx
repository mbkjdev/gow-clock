import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import './Auth.css'

export function Auth() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      })
      if (error) setError(error.message)
      else if (!data.session) setNotice('Check your email to confirm your account, then sign in.')
    }
    setBusy(false)
  }

  return (
    <div className="auth">
      <form className="auth__form" onSubmit={submit}>
        <div className="auth__brand">
          <span className="auth__wordmark mono">hours</span>
          <span className="auth__sub">Personal billable-hours log</span>
        </div>

        <div className="auth__fields">
          {mode === 'signup' && (
            <label className="auth__field">
              <span className="field-label">Name</span>
              <input className="input auth__input" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label className="auth__field">
            <span className="field-label">Email</span>
            <input
              className="input auth__input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="auth__field">
            <span className="field-label">Password</span>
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
          {mode === 'signin' ? 'Sign in' : 'Create account'}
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
          {mode === 'signin' ? 'No account? Create one' : 'Have an account? Sign in'}
        </button>
      </form>
    </div>
  )
}
