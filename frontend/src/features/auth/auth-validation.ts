export type AuthPage = 'sign-in' | 'sign-up'
export type AuthFields = { name: string; email: string; password: string }
export type FieldErrors = Partial<Record<keyof AuthFields, string>>

export const passwordHint =
  'Use 8 or more characters with a letter, a number, and a special character.'

export function validateAuth(fields: AuthFields, page: AuthPage): FieldErrors {
  const errors: FieldErrors = {}
  if (page === 'sign-up' && !/^.{3,100}$/su.test(fields.name.trim())) {
    errors.name = 'Enter a name between 3 and 100 characters.'
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) ||
    fields.email.trim().length > 254
  ) {
    errors.email = 'Enter a valid email address.'
  }
  if (!fields.password) {
    errors.password = 'Enter your password.'
  } else if (!/^.{1,128}$/su.test(fields.password)) {
    errors.password = 'Use a password of 128 characters or fewer.'
  } else if (
    page === 'sign-up' &&
    (!/^.{8,}$/su.test(fields.password) ||
      !/\p{L}/u.test(fields.password) ||
      !/\p{Nd}/u.test(fields.password) ||
      !/[\p{P}\p{S}]/u.test(fields.password))
  ) {
    errors.password = passwordHint
  }
  return errors
}
