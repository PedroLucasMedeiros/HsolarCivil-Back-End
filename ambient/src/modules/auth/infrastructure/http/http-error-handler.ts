import type { FastifyReply, FastifyRequest } from 'fastify';
import { DomainError, AdminAlreadyExistsError } from '../../domain/errors/domain.errors.js';
import {
  ForbiddenError,
  InvalidTokenError,
  OAuthAuthenticationError,
  UnsupportedProviderError,
  UserNotFoundError,
} from '../../application/errors/application.errors.js';
import { InvalidOAuthStateError } from './http.errors.js';

function statusOf(error: unknown): number {
  if (error instanceof UnsupportedProviderError) return 400;
  if (error instanceof InvalidOAuthStateError) return 400;
  if (error instanceof InvalidTokenError) return 401;
  if (error instanceof OAuthAuthenticationError) return 401;
  if (error instanceof ForbiddenError) return 403;
  if (error instanceof UserNotFoundError) return 404;
  if (error instanceof AdminAlreadyExistsError) return 409;
  if (error instanceof DomainError) return 422;

  // erros do próprio Fastify (JSON inválido, etc.) já trazem statusCode
  const code = (error as { statusCode?: unknown })?.statusCode;
  if (typeof code === 'number' && code >= 400 && code < 500) return code;

  return 500;
}

export function httpErrorHandler(error: unknown, request: FastifyRequest, reply: FastifyReply) {
  const status = statusOf(error);

  if (status >= 500) {
    request.log.error(error);
    return reply.status(500).send({ error: 'InternalServerError', message: 'Internal server error.' });
  }

  const err = error as Error;
  return reply.status(status).send({ error: err.name, message: err.message });
}