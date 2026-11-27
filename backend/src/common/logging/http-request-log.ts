import { STATUS_CODES } from 'node:http';
import { performance } from 'node:perf_hooks';
import type { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

interface RequestLog {
  startedAt: number;
  observing: boolean;
  stack?: string;
}

const requestLogs = new WeakMap<Request, RequestLog>();

function getRequestLog(request: Request): RequestLog {
  const existing = requestLogs.get(request);
  if (existing) {
    return existing;
  }

  const log: RequestLog = { startedAt: performance.now(), observing: false };
  requestLogs.set(request, log);
  return log;
}

export function startHttpRequestLog(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  getRequestLog(request);
  next();
}

export function recordHttpException(
  request: Request,
  status: number,
  exception: unknown,
): void {
  if (status >= 500 && status < 600 && exception instanceof Error) {
    // Stack headers can include raw exception messages and submitted values.
    const { stack } = exception;
    const header = Error.prototype.toString.call(exception);
    if (stack?.startsWith(`${header}\n`)) {
      getRequestLog(request).stack = stack
        .slice(header.length + 1)
        .split('\n')
        .filter((line) => /^\s+at .+:\d+:\d+\)?$/.test(line))
        .join('\n');
    }
  }
}

export function logHttpResponse(
  request: Request,
  response: Response,
  logger: Logger,
): void {
  const log = getRequestLog(request);
  if (log.observing) {
    return;
  }

  log.observing = true;
  const { method, path } = request;
  response.once('finish', () => {
    const { statusCode } = response;
    const duration = Math.round(performance.now() - log.startedAt);
    const summary = `${method} ${path} - ${statusCode} (${duration}ms)`;
    if (statusCode >= 500) {
      const message = `${summary} - ${STATUS_CODES[statusCode] ?? 'Server error'}`;
      if (log.stack) {
        logger.error(message, log.stack);
      } else {
        logger.error(message);
      }
    } else if (statusCode >= 400) {
      logger.warn(
        `${summary} - ${STATUS_CODES[statusCode] ?? 'Request failed'}`,
      );
    } else {
      logger.log(summary);
    }
  });
}
