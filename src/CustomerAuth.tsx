import { useState } from 'react'

type CustomerUser = {
  id: number
  name: string
  email: string
}

type CustomerAuthProps = {
  onAuth: (token: string, user: CustomerUser) => void
  onClose: () => void
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '') + '/api'

function CustomerAuth({ onAuth, onClose }: CustomerAuthProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')

    if (mode === 'register' && password !== passwordConfirmation) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const endpoint = mode === 'login' ? '/login' : '/register'

      const body =
        mode === 'login'
          ? { email, password }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
              password_confirmation: passwordConfirmation,
            }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      })

      const data = await response.json()

      if (!response.ok) {
        const validationMessages = data.errors
          ? Object.values(data.errors).flat().join(' ')
          : ''

        throw new Error(
          validationMessages || data.message || 'Authentication failed.'
        )
      }

      if (!data.token || !data.user) {
        throw new Error('The server returned an invalid authentication response.')
      }

      onAuth(data.token, data.user)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '13px',
    marginBottom: '14px',
    border: '1px solid #d5d5d5',
    borderRadius: '8px',
    boxSizing: 'border-box',
    fontSize: '15px',
  }

  const buttonStyle: React.CSSProperties = {
    width: '100%',
    padding: '14px',
    background: '#6c35e8',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 600,
    cursor: 'pointer',
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(0, 0, 0, 0.65)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          background: '#ffffff',
          color: '#222222',
          borderRadius: '14px',
          padding: '30px',
          position: 'relative',
          boxSizing: 'border-box',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication"
          style={{
            position: 'absolute',
            top: '12px',
            right: '16px',
            border: 'none',
            background: 'transparent',
            fontSize: '26px',
            cursor: 'pointer',
          }}
        >
          ×
        </button>

        <h2 style={{ marginTop: 0 }}>
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h2>

        <p style={{ color: '#666666', marginBottom: '24px' }}>
          {mode === 'login'
            ? 'Sign in to your Eneba marketplace account.'
            : 'Register to create your customer account.'}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              maxLength={255}
              required
              style={inputStyle}
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            style={inputStyle}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            minLength={8}
            required
            style={inputStyle}
          />

          {mode === 'register' && (
            <input
              type="password"
              placeholder="Confirm password"
              value={passwordConfirmation}
              onChange={(event) =>
                setPasswordConfirmation(event.target.value)
              }
              autoComplete="new-password"
              minLength={8}
              required
              style={inputStyle}
            />
          )}

          {error && (
            <p
              role="alert"
              style={{
                color: '#c62828',
                background: '#ffebee',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '14px',
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...buttonStyle,
              opacity: loading ? 0.65 : 1,
            }}
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '22px' }}>
          {mode === 'login'
            ? "Don't have an account?"
            : 'Already have an account?'}
          {' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
            }}
            style={{
              border: 'none',
              background: 'none',
              color: '#6c35e8',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {mode === 'login' ? 'Register' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}

export default CustomerAuth
