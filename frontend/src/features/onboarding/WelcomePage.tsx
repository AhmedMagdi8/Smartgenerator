import { useState } from 'react'
import { signOut, type UserProfile } from '../auth/auth-api'

export function WelcomePage({
  user,
  onSignedOut,
}: {
  user: UserProfile
  onSignedOut: () => void
}) {
  const [gettingStarted, setGettingStarted] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

  async function logout() {
    setSigningOut(true)
    setError('')
    try {
      await signOut()
      onSignedOut()
    } catch {
      setError('We couldn’t sign you out. Try again in a moment.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="auth-panel">
      <div className="account-details">
        <strong>{user.name}</strong>
        <span>{user.email}</span>
      </div>
      <button
        className="btn btn--primary auth-submit"
        type="button"
        aria-expanded={gettingStarted}
        aria-controls="getting-started"
        onClick={() => setGettingStarted((open) => !open)}
      >
        {gettingStarted ? 'Hide getting started' : 'Get started'}
      </button>
      <div
        className="getting-started"
        id="getting-started"
        hidden={!gettingStarted}
      >
        <h2>Plan your first course</h2>
        <ol>
          <li>Choose a topic and decide who needs to learn it.</li>
          <li>
            Write down one thing learners should be able to do afterwards.
          </li>
          <li>Gather the examples or documents you want to teach from.</li>
        </ol>
      </div>
      <button
        className="btn btn--secondary sign-out"
        type="button"
        disabled={signingOut}
        onClick={logout}
      >
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
