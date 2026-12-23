import { randomBytes } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { Role } from '../../domain/value-object/role.vo.js';
import { ForbiddenError, InvalidTokenError } from '../../application/errors/application.errors.js';
import type { TokenPayLoad, TokenServicePort } from '../../application/ports/token-service.port.js';
import type { AuthenticateWithSocialUseCase } from '../../application/use-cases/authenticate-with-social.use-case.js';
import type { GetAuthorizationUrlUseCase } from '../../application/use-cases/get-authorization-url.use-case.js';
import type { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use-case.js';
import { InvalidOAuthStateError } from './http.errors.js';
import '@fastify/cookie'

export interface AuthRoutesDeps {
  authenticateWithSocial: AuthenticateWithSocialUseCase;
  getAuthorizationUrl: GetAuthorizationUrlUseCase;
  getCurrentUser: GetCurrentUserUseCase;
  tokenService: TokenServicePort;
  secureCookies: boolean;
}

const STATE_COOKIE = 'oauth_state';

async function authenticate(request: FastifyRequest, tokens: TokenServicePort): Promise<TokenPayLoad> {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new InvalidTokenError();
  return tokens.verify(header.slice('Bearer '.length));
}

export async function registerAuthRoutes(app: FastifyInstance, deps: AuthRoutesDeps) {
  // 1. Início do fluxo: redireciona para a página de consentimento do provedor
  app.get<{ Params: { provider: string } }>('/auth/:provider', async (request, reply) => {
    const state = randomBytes(16).toString('hex');
    const url = deps.getAuthorizationUrl.execute({ provider: request.params.provider, state });

    reply.setCookie(STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: deps.secureCookies,
      path: '/auth',
      maxAge: 600,
    });
    return reply.redirect(url);
  });

  // 2. Retorno do provedor: troca o code pelo nosso token
  app.get<{
    Params: { provider: string };
    Querystring: { code?: string; state?: string };
  }>('/auth/:provider/callback', async (request, reply) => {
    const { code, state } = request.query;
    const expectedState = request.cookies[STATE_COOKIE];
    reply.clearCookie(STATE_COOKIE, { path: '/auth' });

    if (!code || !state || !expectedState || state !== expectedState) {
      throw new InvalidOAuthStateError();
    }

    return deps.authenticateWithSocial.execute({
      provider: request.params.provider,
      authorizationCode: code,
    });
  });

  // 3. Rota protegida: qualquer usuário autenticado
  app.get('/me', async (request) => {
    const auth = await authenticate(request, deps.tokenService);
    return deps.getCurrentUser.execute({ userID: auth.sub });
  });

  // 4. Rota protegida: só ADMIN
  app.get('/admin/ping', async (request) => {
    const auth = await authenticate(request, deps.tokenService);
    if (auth.role !== Role.ADMIN) throw new ForbiddenError();
    return { message: 'pong, admin' };
  });
}