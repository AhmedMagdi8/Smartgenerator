import { randomUUID } from 'node:crypto';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { RedisService } from '../../redis/redis.service.js';
import { AuthSession } from '../schemas/auth-session.schema.js';

const activeSession = '1';
const revokedSession = '0';
const cacheLeaseSeconds = 5;

// A logout or Redis restart invalidates the lease before a stale read can refill the cache.
const restoreSessionIfLeased = `
  local current = redis.call('GET', KEYS[1])
  if current == ARGV[1] then
    redis.call('SET', KEYS[1], ARGV[2], 'PXAT', ARGV[3])
    return ARGV[2]
  end
  return current or false
`;

@Injectable()
export class AuthSessionsRepository implements OnModuleInit {
  private readonly logger = new Logger(AuthSessionsRepository.name);

  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessions: Model<AuthSession>,
    private readonly redis: RedisService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.sessions.createIndexes();
  }

  async create(
    id: string,
    userId: string,
    expiresAtSeconds: number,
  ): Promise<void> {
    await this.sessions.create({
      _id: id,
      userId,
      expiresAt: new Date(expiresAtSeconds * 1000),
    });

    try {
      await this.setCachedSession(
        this.key(id, userId),
        activeSession,
        expiresAtSeconds,
      );
    } catch (error) {
      await this.sessions
        .deleteOne({ _id: id, userId })
        .exec()
        .catch(() => {
          this.logger.warn(
            'Could not roll back the MongoDB session after a failed sign-in',
          );
        });
      throw error;
    }
  }

  async isActive(id: string, userId: string): Promise<boolean> {
    const key = this.key(id, userId);
    const cached = await this.redis.execute((client) => client.get(key));
    if (cached === activeSession || cached === revokedSession) {
      return cached === activeSession;
    }

    const lease = randomUUID();
    const previous =
      cached ??
      (await this.redis.execute((client) =>
        client.set(key, lease, {
          condition: 'NX',
          GET: true,
          expiration: { type: 'EX', value: cacheLeaseSeconds },
        }),
      ));
    if (previous === activeSession || previous === revokedSession) {
      return previous === activeSession;
    }

    const session = await this.findActiveSession(id, userId);
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      return false;
    }
    const state = await this.redis.execute((client) =>
      client.eval(restoreSessionIfLeased, {
        keys: [key],
        arguments: [
          lease,
          activeSession,
          session.expiresAt.getTime().toString(),
        ],
      }),
    );
    if (state === activeSession || state === revokedSession) {
      return state === activeSession;
    }
    if (previous !== null && state === previous) {
      return true;
    }
    // The lease expired or was evicted. Recheck without publishing this result.
    return (await this.findActiveSession(id, userId)) !== null;
  }

  async revoke(
    id: string,
    userId: string,
    expiresAtSeconds: number,
  ): Promise<void> {
    const key = this.key(id, userId);
    await this.setCachedSession(key, revokedSession, expiresAtSeconds);
    await this.sessions
      .updateOne(
        { _id: id, userId, endedAt: { $exists: false } },
        { $set: { endedAt: new Date() } },
      )
      .exec();
    // Redis may have evicted the marker while the MongoDB write was in flight.
    await this.setCachedSession(key, revokedSession, expiresAtSeconds);
  }

  private findActiveSession(id: string, userId: string) {
    return this.sessions
      .findOne({
        _id: id,
        userId,
        endedAt: { $exists: false },
        expiresAt: { $gt: new Date() },
      })
      .select('expiresAt')
      .lean()
      .exec();
  }

  private async setCachedSession(
    key: string,
    state: typeof activeSession | typeof revokedSession,
    expiresAtSeconds: number,
  ): Promise<void> {
    await this.redis.execute((client) =>
      client.set(key, state, {
        expiration: { type: 'EXAT', value: expiresAtSeconds },
      }),
    );
  }

  private key(id: string, userId: string): string {
    return `easygenerator:auth:session:${userId}:${id}`;
  }
}
