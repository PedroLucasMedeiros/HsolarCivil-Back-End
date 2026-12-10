import { SignJWT, jwtVerify } from 'jose';
import { Role } from '../../../domain/value-object/role.vo.js';
import type { TokenPayLoad, TokenServicePort } from '../../../application/ports/token-service.port.js';
import { InvalidTokenError } from '../../../application/errors/application.errors.js';

function isRole(value: unknown): value is Role {
  return value === Role.ADMIN || value === Role.DEFAULT;
}

export class JoseTokenService implements TokenServicePort {
  private readonly key: Uint8Array;

  constructor(secret: string, private readonly expiresInSeconds = 3600) {
    if (secret.length < 32) {
      throw new Error('JWT secret must have at least 32 characters.');
    }
    this.key = new TextEncoder().encode(secret);
  }

  async sign(payload: TokenPayLoad): Promise<string> {
    return new SignJWT({ role: payload.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${this.expiresInSeconds}s`)
      .sign(this.key);
  }

  async verify(token: string): Promise<TokenPayLoad> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: ['HS256'] });
      if (!payload.sub || !isRole(payload.role)) throw new Error('malformed payload');
      return { sub: payload.sub, role: payload.role };
    } catch {
      throw new InvalidTokenError();
    }
  }
}