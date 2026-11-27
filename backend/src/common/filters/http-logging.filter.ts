import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Request, Response } from 'express';
import {
  logHttpResponse,
  recordHttpException,
} from '../logging/http-request-log.js';

@Catch()
export class HttpLoggingFilter extends BaseExceptionFilter<unknown> {
  private readonly logger = new Logger('HTTP');

  override catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const httpException = this.toHttpException(exception);

    recordHttpException(request, httpException.getStatus(), exception);
    logHttpResponse(request, response, this.logger);
    super.catch(httpException, host);
  }

  private toHttpException(exception: unknown): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }

    // Keep Nest's response format while routing errors through the HTTP logger.
    if (this.isHttpError(exception)) {
      return new HttpException(
        this.getHttpErrorMessage(exception),
        exception.statusCode,
      );
    }

    return new HttpException(
      'Internal server error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
