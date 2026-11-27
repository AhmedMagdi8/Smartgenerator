import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class TrustedOriginGuard implements CanActivate {
  private readonly trustedOrigins: ReadonlySet<string>;

  constructor(config: ConfigService) {
    const origins =
      config
        .get<string>('AUTH_TRUSTED_ORIGIN')
        ?.split(',')
        .map((origin) => origin.trim()) ?? [];
    if (
      origins.length === 0 ||
      origins.some(
        (origin) =>
          !/^https?:\/\//.test(origin) || URL.parse(origin)?.origin !== origin,
      )
    ) {
      throw new Error(
        'Set AUTH_TRUSTED_ORIGIN to one or more comma-separated browser origins, without trailing slashes.',
      );
    }
    this.trustedOrigins = new Set(origins);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const { origin } = request.headers;
    if (!origin || !this.trustedOrigins.has(origin)) {
      throw new ForbiddenException('Untrusted request origin');
    }
    return true;
  }
}
