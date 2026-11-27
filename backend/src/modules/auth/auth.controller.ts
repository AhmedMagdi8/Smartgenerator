import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import {
  readSessionCookie,
  sessionCookieName,
  sessionCookieOptions,
} from './auth-cookie.js';
import { sessionDurationSeconds } from './auth.config.js';
import { AuthService } from './auth.service.js';
import {
  signInSchema,
  signUpSchema,
  type SignInDto,
  type SignUpDto,
} from './dtos/auth.dto.js';
import { SessionGuard } from './guards/session.guard.js';
import { TrustedOriginGuard } from './guards/trusted-origin.guard.js';
import type { AuthenticatedRequest } from './interfaces/authenticated-request.interface.js';
import type { UserProfile } from './interfaces/user-profile.interface.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  @UseGuards(TrustedOriginGuard, ThrottlerGuard)
  @UsePipes(StandardSchemaValidationPipe)
  signUp(
    @Body({ schema: signUpSchema }) input: SignUpDto,
  ): Promise<UserProfile> {
    return this.auth.signUp(input);
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @UseGuards(TrustedOriginGuard, ThrottlerGuard)
  @UsePipes(StandardSchemaValidationPipe)
  async signIn(
    @Body({ schema: signInSchema }) input: SignInDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserProfile> {
    const { user, token } = await this.auth.signIn(input);
    response.cookie(sessionCookieName, token, {
      ...sessionCookieOptions,
      maxAge: sessionDurationSeconds * 1000,
    });
    return user;
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @UseGuards(SessionGuard)
  getProfile(@Req() request: AuthenticatedRequest): UserProfile {
    return request.authUser;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @UseGuards(TrustedOriginGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.signOut(readSessionCookie(request));
    response.clearCookie(sessionCookieName, sessionCookieOptions);
  }
}
