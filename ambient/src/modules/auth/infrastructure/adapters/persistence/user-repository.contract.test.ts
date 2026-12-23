import { describe, it, beforeEach, afterEach, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import { User, type SocialProvider } from '../../../domain/entities/user.entity.js';
import { AdminAlreadyExistsError } from '../../../domain/errors/domain.errors.js';
import { UserAlreadyRegisteredError } from '../../../application/errors/application.errors.js';
import type { UserRepositoryPort } from '../../../application/ports/user-repository.port.js';
import { InMemoryUserRepository } from './in-memory-user.repository.js';
import { MongoUserRepository } from './mongo/mongo-user.repository.js';
import { ensureUserIndexes } from './mongo/user.indexes.js';
import type { UserDocument } from './mongo/user.document.js';

let counter = 0;
function makeUser(opts: { providerUserId?: string; provider?: SocialProvider; admin?: boolean } = {}) {
  counter++;
  const user = User.create({
    id: `id-${counter}`,
    email: `user${counter}@mail.com`,
    name: `User ${counter}`,
    provider: opts.provider ?? 'google',
    providerUserId: opts.providerUserId ?? `pid-${counter}`,
  });
  if (opts.admin) user.promoteToAdmin();
  return user;
}

type Setup = () => Promise<{ repo: UserRepositoryPort; teardown: () => Promise<void> }>;

// Uma única suíte, executada contra cada adapter
function userRepositoryContract(name: string, setup: Setup) {
  describe(`UserRepositoryPort: ${name}`, () => {
    let repo: UserRepositoryPort;
    let teardown: () => Promise<void>;

    beforeEach(async () => ({ repo, teardown } = await setup()));
    afterEach(async () => teardown());

    it('salva e recupera por id, preservando todos os campos', async () => {
      const user = makeUser();
      await repo.save(user);
      const found = await repo.findById(user.id);
      assert.equal(found?.email, user.email);
      assert.equal(found?.role, user.role);
      assert.equal(found?.createdAt.getTime(), user.createdAt.getTime());
    });

    it('retorna null quando não encontra', async () => {
      assert.equal(await repo.findById('nao-existe'), null);
      assert.equal(await repo.findByProvide('google', 'nao-existe'), null);
      assert.equal(await repo.findAdmin(), null);
    });

    it('encontra por provedor e identifica o admin', async () => {
      const admin = makeUser({ admin: true, providerUserId: 'abc' });
      await repo.save(admin);
      assert.equal((await repo.findByProvide('google', 'abc'))?.id, admin.id);
      assert.equal((await repo.findAdmin())?.id, admin.id);
    });

    it('save é upsert: salvar o mesmo id atualiza', async () => {
      const user = makeUser();
      await repo.save(user);
      user.promoteToAdmin();
      await repo.save(user);
      assert.equal((await repo.findById(user.id))?.role, 'ADMIN');
    });

    it('rejeita um segundo ADMIN', async () => {
      await repo.save(makeUser({ admin: true }));
      await assert.rejects(repo.save(makeUser({ admin: true })), AdminAlreadyExistsError);
    });

    it('permite vários usuários DEFAULT', async () => {
      await repo.save(makeUser());
      await repo.save(makeUser());
    });

    it('rejeita a mesma identidade social em outro usuário', async () => {
      await repo.save(makeUser({ providerUserId: 'mesmo' }));
      await assert.rejects(
        repo.save(makeUser({ providerUserId: 'mesmo' })),
        UserAlreadyRegisteredError,
      );
    });
  });
}

userRepositoryContract('InMemory', async () => ({
  repo: new InMemoryUserRepository(),
  teardown: async () => {},
}));

describe('Mongo (infra de teste)', () => {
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

  userRepositoryContract('Mongo', async () => {
    const users = client.db(`test_${counter}_${Date.now()}`).collection<UserDocument>('users');
    await ensureUserIndexes(users);
    return {
      repo: new MongoUserRepository(users),
      teardown: async () => { await users.drop(); },
    };
  });
});