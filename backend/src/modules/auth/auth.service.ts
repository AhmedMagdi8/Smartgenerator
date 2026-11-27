import { randomBytes, randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
  type OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { argon2id, hash, verify, type HashOptions } from 'argon2';
import { sessionDurationSeconds } from './auth.config.js';
import type { SignInDto, SignUpDto } from './dtos/auth.dto.js';
import type { UserProfile } from './interfaces/user-profile.interface.js';
import { AuthSessionsRepository } from './repositories/auth-sessions.repository.js';
import { UsersRepository } from './repositories/users.repository.js';

const passwordHashOptions = {
  type: argon2id,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
} satisfies HashOptions;

type SessionClaims = { sub: string; jti: string; exp: number };

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private dummyPasswordHash: string;

  constructor(
    private readonly users: UsersRepository,
    private readonly sessions: AuthSessionsRepository,
    private readonly jwt: JwtService,
  ) {}

  async onModuleInit(): Promise<void> {
    // Unknown emails should take the same password-verification path.
    this.dummyPasswordHash = await hash(randomBytes(32), passwordHashOptions);
  }

  async signUp({ email, name, password }: SignUpDto): Promise<UserProfile> {
    const passwordHash = await hash(password, passwordHashOptions);
    const user = await this.users.create({ email, name, passwordHash });
    if (!user) {
      this.logger.warn(
        'Signup rejected because the email is already registered',
      );
      throw new ConflictException('An account with this email already exists');
    }
    this.logger.log('Created a user account');
    return user;
  }

  async signIn({
    email,
    password,
  }: SignInDto): Promise<{ user: UserProfile; token: string }> {
    const account = await this.users.findCredentialsByEmail(email);
    const matches = await verify(
      account?.passwordHash ?? this.dummyPasswordHash,
      password,
    );
    if (!account || !matches) {
      this.logger.warn('Sign-in rejected because credentials are invalid');
      throw new UnauthorizedException('Invalid email or password');
    }

    const user = { id: account.id, email: account.email, name: account.name };
    const sessionId = randomUUID();
    const expiresAt = Math.floor(Date.now() / 1000) + sessionDurationSeconds;
    const token = await this.jwt.signAsync({
      sub: user.id,
      jti: sessionId,
      exp: expiresAt,
    });
    await this.sessions.create(sessionId, user.id, expiresAt);
    this.logger.log('Started an auth session');
    return { user, token };
  }

  async authenticate(token: string | undefined): Promise<UserProfile> {
    const claims = await this.verifySessionToken(token);
    if (claims && (await this.sessions.isActive(claims.jti, claims.sub))) {
      const user = await this.users.findById(claims.sub);
      if (user) {
        this.logger.log('Loaded the authenticated user profile');
        return user;
      }
      this.logger.warn('Active session has no matching user account');
    }
    throw new UnauthorizedException();
  }

  async signOut(token: string | undefined): Promise<void> {
    const claims = await this.verifySessionToken(token);
    if (claims) {
      await this.sessions.revoke(claims.jti, claims.sub, claims.exp);
      this.logger.log('Ended an auth session');
    }
  }

  private async verifySessionToken(
    token: string | undefined,
  ): Promise<SessionClaims | null> {
    if (!token) {
      return null;
    }
    try {
      const claims = await this.jwt.verifyAsync<Partial<SessionClaims>>(token);
      if (
        typeof claims.sub === 'string' &&
        /^[a-f\d]{24}$/.test(claims.sub) &&
        typeof claims.jti === 'string' &&
        typeof claims.exp === 'number'
      ) {
        return { sub: claims.sub, jti: claims.jti, exp: claims.exp };
      }
    } catch {
      return null;
    }
    return null;
  }
}
