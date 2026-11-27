import { Logger, type LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { startHttpRequestLog } from './common/logging/http-request-log.js';
import { AppModule } from './modules/app/app.module.js';

async function bootstrap() {
  const environment = process.env.NODE_ENV ?? 'development';
  const logger: LogLevel[] = ['log', 'warn', 'error'];
  if (environment !== 'production') {
    logger.push('debug', 'verbose');
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger,
  });
  const trustedProxy = process.env.TRUST_PROXY?.trim();
  if (trustedProxy) {
    app.set('trust proxy', trustedProxy);
  }
  app.use(startHttpRequestLog);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
  new Logger('Bootstrap').log(
    `Listening at ${await app.getUrl()} (${environment})`,
  );
}
await bootstrap();
