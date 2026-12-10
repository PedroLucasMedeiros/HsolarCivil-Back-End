import { AuthenticateWithSocialUseCase } from './modules/auth/application/use-cases/authenticate-with-social.use-case.js';
import { UnsupportedProviderError } from './modules/auth/application/errors/application.errors.js';
import type { User } from './modules/auth/domain/entities/user.entity.js';
import type { UserRepositoryPort } from './modules/auth/application/ports/user-repository.port.js';
import type { OAuthProviderPort } from './modules/auth/application/ports/oauth-provide.port.js';
import type { OAuthProviderFactoryPort } from './modules/auth/application/ports/oauth-provider-factory.port.js';
import type { TokenServicePort } from './modules/auth/application/ports/token-service.port.js';
import type { IdGeneratorPort } from './modules/auth/application/ports/id-generator.port.js';

const users = new Map<string, User>();

const repo: UserRepositoryPort = {
  findById: async (id) => users.get(id) ?? null,
  findByProvide: async (p, pid) =>
    [...users.values()].find((u) => u.provider === p && u.providerUserId === pid) ?? null,
  findAdmin: async () => [...users.values()].find((u) => u.isAdmin()) ?? null,
  save: async (u) => { users.set(u.id, u); },
};

const fakeGoogle: OAuthProviderPort = { 
  name: 'google',
  getAuthorizationUrl: (state) => `fake-url?state=${state}`,
  authenticate: async (code) => ({
    provider: 'google',
    providerIdUser: `g-${code}`,
    email: `${code}@gmail.com`,
    name: code,
  }),
};

const factory: OAuthProviderFactoryPort = {
  create: (p) => {
    if (p !== 'google') throw new UnsupportedProviderError(p);
    return fakeGoogle;
  },
};

const tokens: TokenServicePort = {
  sign: async (p) => `token.${p.sub}.${p.role}`,
  verify: async () => { throw new Error('não usado aqui'); },
};

let n = 0;
const ids: IdGeneratorPort = { generate: () => `id-${++n}` };

const useCase = new AuthenticateWithSocialUseCase(factory, repo, tokens, ids);


async function main(){

console.log('---------Teste---------')
console.log('')
console.log('')
const ana = await useCase.execute({ provider: 'google', authorizationCode: 'ana' });
console.log(ana.user.name, ana.user.role, ana.accessToken);

const bruno = await useCase.execute({ provider: 'google', authorizationCode: 'bruno' });
console.log(bruno.user.name, bruno.user.role, bruno.accessToken);

const anaDeNovo = await useCase.execute({ provider: 'google', authorizationCode: 'ana' });
console.log('ana de novo:', anaDeNovo.user.role, anaDeNovo.accessToken);

try {
  await useCase.execute({ provider: 'github', authorizationCode: 'x' });
} catch (e) {
  console.log((e as Error).message);
}
console.log('')
console.log('')
console.log('-----------------------')

}

main()
