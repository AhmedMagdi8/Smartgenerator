import { parseCookie } from 'cookie';
import type { CookieOptions, Request } from 'express';

export const sessionCookieName = '__Host-easygenerator-session';
export const sessionCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
} satisfies CookieOptions;

export function readSessionCookie(request: Request): string | undefined {
  return parseCookie(request.headers.cookie ?? '')[sessionCookieName];
}
