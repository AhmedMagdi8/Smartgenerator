import type { ConfigService } from '@nestjs/config';
import type { JwtModuleOptions } from '@nestjs/jwt';

export const sessionDurationSeconds = 15 * 60;

const tokenContext = { issuer: 'easygenerator', audience: 'easygenerator-web' };

export function createJwtOptions(config: ConfigService): JwtModuleOptions {
  const secret = config.get<string>('AUTH_JWT_SECRET')?.trim();
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error(
      'Set AUTH_JWT_SECRET to a random secret of at least 32 bytes.',
    );
  }
  return {
    secret,
    signOptions: { ...tokenContext, algorithm: 'HS256' },
    verifyOptions: { ...tokenContext, algorithms: ['HS256'] },
  };
}
