import { AuthenticateWithSocialUseCase } from './modules/auth/application/use-cases/authenticate-with-social.use-case.js';
import type { OAuthProviderPort } from './modules/auth/application/ports/oauth-provide.port.js';
import { InMemoryUserRepository } from './modules/auth/infrastructure/adapters/persistence/in-memory-user.repository.js';
import { UuidIdGenerator } from './modules/auth/infrastructure/adapters/id/uuid-id.generator.js';
import { JoseTokenService } from './modules/auth/infrastructure/adapters/token/jose-token.service.js';
import { GoogleOAuthProvider } from './modules/auth/infrastructure/adapters/oauth/google-oauth.provider.js';
import { LinkedInOAuthProvider } from './modules/auth/infrastructure/adapters/oauth/linkedin-oauth.provider.js';
import { OAuthProviderFactory } from './modules/auth/infrastructure/adapters/oauth/oauth-provider.factory.js';

const config = { clientID: 'cid', clientSecret: 'secret', redirectUri: 'http://localhost:3000/cb' };

// Um Google "de mentira" no lugar do real, só para não depender de rede
const fakeGoogle: OAuthProviderPort = {
  name: 'google',
  getAuthorizationUrl: (s) => `fake?state=${s}`,
  authenticate: async (code) => ({
    provider: 'google',
    providerIdUser: `g-${code}`,
    email: `${code}@gmail.com`,
    name: code,
  }),
};

const tokens = new JoseTokenService('uma-chave-secreta-com-mais-de-32-caracteres!');
const factory = new OAuthProviderFactory([fakeGoogle, new LinkedInOAuthProvider(config)]);
const useCase = new AuthenticateWithSocialUseCase(
  factory,
  new InMemoryUserRepository(),
  tokens,
  new UuidIdGenerator(),
);


async function main(){
// 1. Caso de uso com adapters reais (menos o provedor social)
const result = await useCase.execute({ provider: 'google', authorizationCode: 'ana' });
console.log(result.user.name, result.user.role);

// 2. O token emitido é verificável
console.log(await tokens.verify(result.accessToken));

// 3. Um token adulterado é rejeitado
try {
  await tokens.verify(result.accessToken + 'x');
} catch (e) {
  console.log((e as Error).name);
}

// 4. A URL de autorização real do Google (não faz chamada de rede)
console.log(new GoogleOAuthProvider(config).getAuthorizationUrl('abc123'));

// 5. Provedor desconhecido
try {
  factory.create('github');
} catch (e) {
  console.log((e as Error).message);
}
}

main()