import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import { AuthenticateWithSocialUseCase } from './authenticate-with-social.use-case.js';
import { MongoUserRepository } from '../../infrastructure/adapters/persistence/mongo/mongo-user.repository.js';
import { ensureUserIndexes } from '../../infrastructure/adapters/persistence/mongo/user.indexes.js';
import type { UserDocument } from '../../infrastructure/adapters/persistence/mongo/user.document.js';
import { UuidIdGenerator } from '../../infrastructure/adapters/id/uuid-id.generator.js';
import { JoseTokenService } from '../../infrastructure/adapters/token/jose-token.service.js';
import type { OAuthProviderPort } from '../ports/oauth-provide.port.js';
import type { OAuthProviderFactoryPort } from '../ports/oauth-provider-factory.port.js';

const fakeGoogle: OAuthProviderPort = {
  name: 'google',
  getAuthorizationUrl: (state) => `fake?state=${state}`,
  authenticate: async (code) => ({
    provider: 'google',
    providerIdUser: `g-${code}`,
    email: `${code}@gmail.com`,
    name: code,
  }),
};
const factory: OAuthProviderFactoryPort = { create: () => fakeGoogle };

describe('AuthenticateWithSocialUseCase sob concorrência (Mongo)', () => {
  let mongod: MongoMemoryServer;
  let client: MongoClient;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    client = await new MongoClient(mongod.getUri()).connect();
  });
  after(async () => {
    await client.close();
    await mongod.stop();
  });

  async function buildUseCase() {
    const users = client.db(`conc_${Date.now()}_${Math.random()}`).collection<UserDocument>('users');
    await ensureUserIndexes(users);
    const useCase = new AuthenticateWithSocialUseCase(
      factory,
      new MongoUserRepository(users),
      new JoseTokenService('uma-chave-secreta-com-mais-de-32-caracteres!'),
      new UuidIdGenerator(),
    );
    return { useCase, users };
  }

  it('20 primeiros logins simultâneos geram exatamente um ADMIN', async () => {
    const { useCase, users } = await buildUseCase();

    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        useCase.execute({ provider: 'google', authorizationCode: `user${i}` }),
      ),
    );

    assert.equal(results.filter((r) => r.user.role === 'ADMIN').length, 1);
    assert.equal(await users.countDocuments({ role: 'ADMIN' }), 1);
    assert.equal(await users.countDocuments(), 20);
    assert.ok(results.every((r) => r.accessToken.length > 0));
  });

  it('5 logins simultâneos do MESMO usuário resultam em um só cadastro', async () => {
    const { useCase, users } = await buildUseCase();

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        useCase.execute({ provider: 'google', authorizationCode: 'ana' }),
      ),
    );

    assert.equal(new Set(results.map((r) => r.user.id)).size, 1);
    assert.equal(await users.countDocuments(), 1);
  });
});