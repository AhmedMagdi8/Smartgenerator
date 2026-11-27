import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';

type RedisClient = ReturnType<typeof createClient>;

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: RedisClient;
  private connectedOnce = false;

  constructor(config: ConfigService) {
    const url = config.get<string>('REDIS_URL')?.trim();
    const parsed = url && URL.parse(url);
    if (
      !parsed ||
      !['redis:', 'rediss:'].includes(parsed.protocol) ||
      !parsed.hostname
    ) {
      throw new Error('Set REDIS_URL to a valid redis:// or rediss:// URL.');
    }

    this.client = createClient({
      url,
      disableOfflineQueue: true,
      socket: {
        connectTimeout: 3000,
        reconnectStrategy: (retries) => {
          if (!this.connectedOnce && retries >= 2) {
            return false;
          }
          return Math.min(250 * (retries + 1), 3000);
        },
      },
    });
    this.client.on('error', () => this.logger.warn('Redis connection error'));
  }

  async onModuleInit(): Promise<void> {
    await this.client.connect();
    this.connectedOnce = true;
  }

  onModuleDestroy(): void {
    if (this.client.isOpen) {
      this.client.destroy();
    }
  }

  async execute<T>(command: (client: RedisClient) => Promise<T>): Promise<T> {
    try {
      return await command(this.client);
    } catch {
      throw new ServiceUnavailableException('Session store unavailable');
    }
  }
}
