import { randomUUID } from 'node:crypto';
import { EventEmitter, once } from 'node:events';
import { Logger, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { parseSetCookie } from 'cookie';
import type { Model } from 'mongoose';
import { createClient } from 'redis';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/modules/app/app.module.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { AuthSession } from '../src/modules/auth/schemas/auth-session.schema.js';
import { User } from '../src/modules/auth/schemas/user.schema.js';
import { RedisService } from '../src/modules/redis/redis.service.js';

type SessionClaims = { sub: string; jti: string; exp: number };

describe('Auth API', () => {
  let app: INestApplication<App>;
  let redis: ReturnType<typeof createClient>;
  let email: string;
  let origin: string;
  let sessionKeys: string[];
  const password = 'Sensible9!Password';
  const name = 'Test User';

  beforeAll(async () => {
    const url = process.env.REDIS_URL;
    if (!url) {
      throw new Error('Set REDIS_URL to the Redis test database.');
    }
    redis = createClient({ url, socket: { reconnectStrategy: false } });
    redis.on('error', () => {});
    await redis.connect();
  });

  afterAll(() => {
    if (redis?.isOpen) {
      redis.destroy();
    }
  });

  beforeEach(async () => {
    email = `${randomUUID()}@example.com`;
    sessionKeys = [];
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<INestApplication<App>>();
    await app.init();
    origin = app
      .get(ConfigService)
      .getOrThrow<string>('AUTH_TRUSTED_ORIGIN')
      .split(',')[0]
      .trim();
  });

  afterEach(async () => {
    try {
      const users = app.get<Model<User>>(getModelToken(User.name));
      const user = await users
        .findOneAndDelete({ email })
        .select('_id')
        .lean()
        .exec();
      if (user) {
        await sessionRecords()
          .deleteMany({ userId: user._id.toHexString() })
          .exec();
      }
      if (sessionKeys.length > 0) {
        await redis.del(sessionKeys);
      }
    } finally {
      await app.close();
    }
  });

  function signUp(overrides: Record<string, unknown> = {}) {
    return request(app.getHttpServer())
      .post('/auth/signup')
      .set('Origin', origin)
      .send({ email, name, password, ...overrides });
  }

  function signIn(overrides: Record<string, unknown> = {}) {
    return request(app.getHttpServer())
      .post('/auth/signin')
      .set('Origin', origin)
      .send({ email, password, ...overrides })
      .expect((response) => {
        if (response.headers['set-cookie']) {
          const { sub, jti } = readSessionClaims(setCookieHeader(response));
          sessionKeys.push(`easygenerator:auth:session:${sub}:${jti}`);
        }
      });
  }

  async function signInAndReadCookie(): Promise<string> {
    const response = await signIn().expect(200);
    return setCookieHeader(response).split(';', 1)[0];
  }

  function setCookieHeader(response: {
    headers: Record<string, unknown>;
  }): string {
    const cookies = response.headers['set-cookie'];
    if (!Array.isArray(cookies) || typeof cookies[0] !== 'string') {
      throw new Error('Expected a Set-Cookie header');
    }
    return cookies[0];
  }

  function readSessionClaims(cookie: string): SessionClaims {
    const { value } = parseSetCookie(cookie);
    if (!value) {
      throw new Error('Expected a session token');
    }
    return app.get(JwtService).decode<SessionClaims>(value);
  }

  function sessionRecords(): Model<AuthSession> {
    return app.get<Model<AuthSession>>(getModelToken(AuthSession.name));
  }

  it('logs finished responses once and keeps request secrets out of errors', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const token = 'test-token-secret';
    const signInFailure = vi
      .spyOn(app.get(AuthService), 'signIn')
      .mockRejectedValueOnce(
        new Error(`Rejected ${email}: ${password}\n    at ${token}:1:1`),
      );

    try {
      await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Origin', origin)
        .expect(204);
      await request(app.getHttpServer()).post('/auth/logout').expect(403);
      await signUp({ token }).expect(400);
      await request(app.getHttpServer())
        .post('/auth/signin')
        .query({ token })
        .set('Origin', origin)
        .send({ email, password })
        .expect(500, { statusCode: 500, message: 'Internal server error' });

      expect(log.mock.calls).toEqual([
        [expect.stringMatching(/^POST \/auth\/logout - 204 \(\d+ms\)$/)],
      ]);
      expect(warn.mock.calls).toEqual([
        [
          expect.stringMatching(
            /^POST \/auth\/logout - 403 \(\d+ms\) - Forbidden$/,
          ),
        ],
        [
          expect.stringMatching(
            /^POST \/auth\/signup - 400 \(\d+ms\) - Bad Request$/,
          ),
        ],
      ]);
      expect(error.mock.calls).toEqual([
        [
          expect.stringMatching(
            /^POST \/auth\/signin - 500 \(\d+ms\) - Internal Server Error$/,
          ),
          expect.stringMatching(/^\s+at /),
        ],
      ]);
      const messages = JSON.stringify([
        ...log.mock.calls,
        ...warn.mock.calls,
        ...error.mock.calls,
      ]);
      for (const secret of [email, password, token]) {
        expect(messages).not.toContain(secret);
      }
    } finally {
      signInFailure.mockRestore();
      log.mockRestore();
      warn.mockRestore();
      error.mockRestore();
    }
  });

  it('registers a normalized user and stores an Argon2id password hash', async () => {
    const response = await signUp({
      email: ` ${email.toUpperCase()} `,
      name: ` ${name} `,
    }).expect(201);
    const users = app.get<Model<User>>(getModelToken(User.name));
    const record = await users
      .findOne({ email })
      .select('+passwordHash')
      .lean()
      .exec();
    expect(record?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(response.body).toEqual({
      id: record?._id.toHexString(),
      email,
      name,
    });
  });

  it.each([
    ['invalid email', { email: 'invalid' }],
    ['short name', { name: ' ab ' }],
    ['short name with supplementary Unicode characters', { name: '𠮷𠮷' }],
    ['short password', { password: 'Ab1!' }],
    ['missing letter', { password: '1234567!' }],
    ['missing number', { password: 'Password!' }],
    ['missing symbol', { password: 'Password1' }],
    ['unexpected field', { admin: true }],
  ])('rejects sign-up with %s', async (_description, fields) => {
    await signUp(fields).expect(400);
  });

  it('returns 409 for one of two concurrent sign-ups with the same normalized email', async () => {
    const responses = await Promise.all([
      signUp(),
      signUp({ email: email.toUpperCase() }),
    ]);
    const statuses = responses.map((response) => response.statusCode);
    expect(statuses.sort((a, b) => a - b)).toEqual([201, 409]);
  });

  it('signs in and returns a secure session cookie and public profile', async () => {
    const registration = await signUp().expect(201);
    const response = await signIn({ email: email.toUpperCase() }).expect(200);
    expect(parseSetCookie(setCookieHeader(response))).toMatchObject({
      name: '__Host-easygenerator-session',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 900,
    });
    expect(response.body).toEqual(registration.body);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('rejects malformed sign-in fields', async () => {
    await signIn({ email: { value: email } }).expect(400);
    await signIn({ password: '' }).expect(400);
  });

  it('uses the same rejection for a wrong password and an unknown email', async () => {
    await signUp().expect(201);
    const wrongPassword = await signIn({ password: 'WrongPassword1!' }).expect(
      401,
    );
    const unknownEmail = await signIn({
      email: `${randomUUID()}@example.com`,
    }).expect(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
    expect(unknownEmail.headers['set-cookie']).toBeUndefined();
  });

  it('limits repeated sign-in attempts', async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await signIn().expect(401);
    }
    await signIn().expect(429);
  });

  it('accepts another explicitly trusted browser origin', async () => {
    await signUp().set('Origin', 'http://127.0.0.1:5173').expect(201);
  });

  it('rejects auth POST requests from an untrusted or missing origin', async () => {
    await signUp().set('Origin', 'https://other.test').expect(403);
    await signIn().unset('Origin').expect(403);
  });

  it('rejects missing, malformed, and expired tokens on the protected endpoint', async () => {
    const registration = await signUp().expect(201);
    const api = request(app.getHttpServer());
    await api.get('/auth/me').expect(401);
    await api
      .get('/auth/me')
      .set('Cookie', '__Host-easygenerator-session=bad-token')
      .expect(401);

    const cookie = await signInAndReadCookie();
    const jwt = app.get(JwtService);
    const { jti } = readSessionClaims(cookie);
    const { id } = registration.body as { id: string };
    const expired = await jwt.signAsync({
      sub: id,
      jti,
      exp: Math.floor(Date.now() / 1000) - 1,
    });
    await api
      .get('/auth/me')
      .set('Cookie', `__Host-easygenerator-session=${expired}`)
      .expect(401);
  });

  it('restores an active MongoDB session after a Redis cache miss', async () => {
    await signUp().expect(201);
    const cookie = await signInAndReadCookie();
    const { exp, jti, sub } = readSessionClaims(cookie);
    const [sessionKey] = sessionKeys;
    const api = request(app.getHttpServer());

    const record = await sessionRecords().findById(jti).lean().exec();
    expect(record).toMatchObject({
      userId: sub,
      createdAt: expect.any(Date),
      expiresAt: new Date(exp * 1000),
    });
    expect(record?.endedAt).toBeUndefined();
    expect(await redis.expireTime(sessionKey)).toBe(exp);
    const findOne = vi.spyOn(sessionRecords(), 'findOne');
    try {
      await api.get('/auth/me').set('Cookie', cookie).expect(200);
      expect(findOne).not.toHaveBeenCalled();
      await redis.expire(sessionKey, 0);
      await api.get('/auth/me').set('Cookie', cookie).expect(200);
      expect(await redis.expireTime(sessionKey)).toBe(exp);
      await api.get('/auth/me').set('Cookie', cookie).expect(200);
      expect(findOne).toHaveBeenCalledTimes(1);
    } finally {
      findOne.mockRestore();
    }
  });

  it('rejects a Redis cache miss when the MongoDB session has expired', async () => {
    await signUp().expect(201);
    const cookie = await signInAndReadCookie();
    const { jti } = readSessionClaims(cookie);
    const [sessionKey] = sessionKeys;

    await sessionRecords().updateOne({ _id: jti }, { expiresAt: new Date(0) });
    await redis.del(sessionKey);
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', cookie)
      .expect(401);
  });

  it('rejects session operations when the Redis connection is unavailable', async () => {
    await signUp().expect(201);
    const cookie = await signInAndReadCookie();
    const api = request(app.getHttpServer());
    app.get(RedisService).onModuleDestroy();

    await api.get('/auth/me').set('Cookie', cookie).expect(503);
    const signInResponse = await signIn().expect(503);
    expect(signInResponse.headers['set-cookie']).toBeUndefined();
    const { sub, jti } = readSessionClaims(cookie);
    expect(await sessionRecords().countDocuments({ userId: sub })).toBe(1);
    const logout = await api
      .post('/auth/logout')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .expect(503);
    expect(logout.headers['set-cookie']).toBeUndefined();
    const record = await sessionRecords().findById(jti).lean().exec();
    expect(record?.endedAt).toBeUndefined();
  });

  it('logs out the current session and rejects replay of its original cookie', async () => {
    const registration = await signUp().expect(201);
    const cookie = await signInAndReadCookie();
    const otherSession = await signInAndReadCookie();
    const api = request(app.getHttpServer());
    const profile = await api.get('/auth/me').set('Cookie', cookie).expect(200);
    expect(profile.body).toEqual(registration.body);

    await api
      .post('/auth/logout')
      .set('Origin', 'https://other.test')
      .set('Cookie', cookie)
      .expect(403);
    await api.get('/auth/me').set('Cookie', cookie).expect(200);

    const logout = await api
      .post('/auth/logout')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .expect(204);
    expect(parseSetCookie(setCookieHeader(logout))).toMatchObject({
      name: '__Host-easygenerator-session',
      value: '',
      expires: new Date(0),
      path: '/',
    });
    await api.get('/auth/me').set('Cookie', cookie).expect(401);
    await api.get('/auth/me').set('Cookie', otherSession).expect(200);
    const { jti } = readSessionClaims(cookie);
    const record = await sessionRecords().findById(jti).lean().exec();
    expect(record?.endedAt).toBeInstanceOf(Date);
    const [sessionKey] = sessionKeys;
    await redis.del(sessionKey);
    await api.get('/auth/me').set('Cookie', cookie).expect(401);

    await api
      .post('/auth/logout')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .expect(204);
    const repeated = await sessionRecords().findById(jti).lean().exec();
    expect(repeated?.endedAt).toEqual(record?.endedAt);
    await api.post('/auth/logout').set('Origin', origin).expect(204);
  });

  it('keeps logout effective when a cache miss read MongoDB before revocation', async () => {
    await signUp().expect(201);
    const cookie = await signInAndReadCookie();
    const { jti } = readSessionClaims(cookie);
    const [sessionKey] = sessionKeys;
    await redis.del(sessionKey);

    const lookupEvents = new EventEmitter();
    const lookupRead = once(lookupEvents, 'read');
    const resumeLookup = once(lookupEvents, 'resume');
    const records = sessionRecords();
    const query = records.findOne({ _id: jti });
    const exec = query.exec.bind(query);
    vi.spyOn(query, 'exec').mockImplementationOnce(async () => {
      const record = await exec();
      lookupEvents.emit('read');
      await resumeLookup;
      return record;
    });
    const findOne = vi.spyOn(records, 'findOne').mockReturnValueOnce(query);
    const api = request(app.getHttpServer());
    const pending = api.get('/auth/me').set('Cookie', cookie).then();

    try {
      await Promise.race([lookupRead, pending]);
      await api
        .post('/auth/logout')
        .set('Origin', origin)
        .set('Cookie', cookie)
        .expect(204);
      // Simulate eviction of the revocation marker before the stale read resumes.
      await redis.del(sessionKey);
    } finally {
      findOne.mockRestore();
      lookupEvents.emit('resume');
    }

    expect((await pending).statusCode).toBe(401);
    await api.get('/auth/me').set('Cookie', cookie).expect(401);
  });
});
