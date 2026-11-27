export interface UserProfile {
  id: string
  email: string
  name: string
}

interface Credentials {
  email: string
  password: string
}

export class AuthApiError extends Error {
  readonly status: number
  readonly details: string[]

  constructor(status: number, details: string[]) {
    super('The authentication request failed.')
    this.status = status
    this.details = details
  }
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`/auth/${path}`, {
    ...options,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null)
    const message =
      data && typeof data === 'object' && 'message' in data
        ? data.message
        : undefined
    const details = Array.isArray(message)
      ? message.filter((item): item is string => typeof item === 'string')
      : []
    throw new AuthApiError(response.status, details)
  }

  return response
}

async function profile(response: Response): Promise<UserProfile> {
  const data: unknown = await response.json()
  if (
    !data ||
    typeof data !== 'object' ||
    !('id' in data) ||
    typeof data.id !== 'string' ||
    !('email' in data) ||
    typeof data.email !== 'string' ||
    !('name' in data) ||
    typeof data.name !== 'string'
  ) {
    throw new Error('Unexpected profile response.')
  }
  return { id: data.id, email: data.email, name: data.name }
}

export async function signUp(
  details: Credentials & { name: string },
): Promise<void> {
  await request('signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(details),
  })
}

export async function signIn(details: Credentials): Promise<UserProfile> {
  return profile(
    await request('signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    }),
  )
}

export async function getCurrentUser(
  signal: AbortSignal,
): Promise<UserProfile | null> {
  try {
    return await profile(await request('me', { signal }))
  } catch (error) {
    if (error instanceof AuthApiError && error.status === 401) {
      return null
    }
    throw error
  }
}

export async function signOut(): Promise<void> {
  await request('logout', { method: 'POST' })
}
