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
  private readonly trustedOrigin: string;

  constructor(config: ConfigService) {
    const origin = config.get<string>('AUTH_TRUSTED_ORIGIN')?.trim();
    if (
      !origin ||
      !/^https?:\/\//.test(origin) ||
      URL.parse(origin)?.origin !== origin
    ) {
      throw new Error(
        'Set AUTH_TRUSTED_ORIGIN to the browser origin, without a trailing slash.',
      );
    }
    this.trustedOrigin = origin;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.headers.origin !== this.trustedOrigin) {
      throw new ForbiddenException('Untrusted request origin');
    }
    return true;
  }
}
