import { useState, type FormEvent, type MouseEvent } from 'react'
import { AuthApiError, signIn, signUp, type UserProfile } from './auth-api'
import {
  passwordHint,
  validateAuth,
  type AuthFields,
  type AuthPage,
  type FieldErrors,
} from './auth-validation'

interface Props {
  page: AuthPage
  registeredEmail: string | null
  onNavigate: (page: AuthPage) => void
  onRegistered: (email: string) => void
  onSignedIn: (user: UserProfile) => void
}

const fieldOrder = ['name', 'email', 'password'] as const

export function AuthForm({
  page,
  registeredEmail,
  onNavigate,
  onRegistered,
  onSignedIn,
}: Props) {
  const registering = page === 'sign-up'
  const action = registering ? 'Create account' : 'Sign in'
  const otherPage = registering ? 'sign-in' : 'sign-up'
  const endpoint = registering ? '/auth/signup' : '/auth/signin'
  const [fields, setFields] = useState<AuthFields>({
    name: '',
    email: registeredEmail ?? '',
    password: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function change(field: keyof AuthFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError('')
  }

  function showFieldErrors(form: HTMLFormElement, nextErrors: FieldErrors) {
    setErrors(nextErrors)
    const firstField = fieldOrder.find((name) => nextErrors[name])
    if (firstField) {
      requestAnimationFrame(() => {
        const input = form.elements.namedItem(firstField)
        if (input instanceof HTMLInputElement) input.focus()
      })
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const form = event.currentTarget
    const nextErrors = validateAuth(fields, page)
    setFormError('')
    showFieldErrors(form, nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const email = fields.email.trim()
    const credentials = { email, password: fields.password }
    try {
      if (registering) {
        await signUp({ ...credentials, name: fields.name.trim() })
        onRegistered(email)
      } else {
        onSignedIn(await signIn(credentials))
      }
    } catch (error) {
      if (error instanceof AuthApiError) {
        if (error.status === 409) {
          showFieldErrors(form, {
            email: 'This email already has an account. Sign in with it.',
          })
          return
        }
        if (error.status === 400) {
          const serverErrors: FieldErrors = {}
          for (const field of fieldOrder) {
            const detail = error.details.find((line) =>
              line.startsWith(`${field}:`),
            )
            if (detail)
              serverErrors[field] = detail.slice(field.length + 1).trim()
          }
          if (Object.keys(serverErrors).length > 0) {
            showFieldErrors(form, serverErrors)
            return
          }
        }
        if (error.status === 401) {
          setFormError('The email or password is incorrect.')
          return
        }
        if (error.status === 429) {
          setFormError('Too many attempts. Wait a minute, then try again.')
          return
        }
      }
      setFormError('We couldn’t complete your request. Try again in a moment.')
    } finally {
      setSubmitting(false)
    }
  }

  function switchPage(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    if (!submitting) onNavigate(otherPage)
  }

  return (
    <div className="auth-panel">
      {registeredEmail && (
        <p className="form-notice" role="status">
          Account created. Sign in to continue.
        </p>
      )}
      <form
        className="auth-form"
        method="post"
        action={endpoint}
        data-endpoint={endpoint}
        onSubmit={submit}
        noValidate
      >
        <fieldset className="form-fields" disabled={submitting}>
          {registering && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                value={fields.name}
                onChange={(event) => change('name', event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'name-error' : undefined}
                required
              />
              {errors.name && (
                <p className="field__error" id="name-error">
                  {errors.name}
                </p>
              )}
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={fields.email}
              onChange={(event) => change('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              required
            />
            {errors.email && (
              <p className="field__error" id="email-error">
                {errors.email}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={registering ? 'new-password' : 'current-password'}
                value={fields.password}
                onChange={(event) => change('password', event.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password
                    ? 'password-error'
                    : registering
                      ? 'password-hint'
                      : undefined
                }
                required
              />
              <button
                className="password-toggle"
                type="button"
                aria-controls="password"
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? 'Hide' : 'Show'}
                <span className="sr-only"> password</span>
              </button>
            </div>
            {errors.password ? (
              <p className="field__error" id="password-error">
                {errors.password}
              </p>
            ) : (
              registering && (
                <p className="field-hint" id="password-hint">
                  {passwordHint}
                </p>
              )
            )}
          </div>
          <button className="btn btn--primary auth-submit" type="submit">
            {submitting
              ? registering
                ? 'Creating account…'
                : 'Signing in…'
              : action}
          </button>
        </fieldset>
        <div className="form__status" role="status" data-form-status>
          {formError && <p className="form-error">{formError}</p>}
          {submitting && (
            <span className="sr-only">
              {registering ? 'Creating account' : 'Signing in'}
            </span>
          )}
        </div>
      </form>
      <p className="auth-switch">
        {registering ? 'Already have an account?' : 'New to Smartgenerator?'}{' '}
        <a
          className="link"
          href={`/${otherPage}`}
          aria-disabled={submitting || undefined}
          onClick={switchPage}
        >
          {registering ? 'Sign in' : 'Create an account'}
        </a>
      </p>
    </div>
  )
}
