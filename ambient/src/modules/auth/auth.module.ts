import { AuthenticateWithSocialUseCase } from "./application/use-cases/authenticate-with-social.use-case.js";
import { GetAuthorizationUrlUseCase } from "./application/use-cases/get-authorization-url.use-case.js";
import { GetCurrentUserUseCase } from "./application/use-cases/get-current-user.use-case.js";
import { UuidIdGenerator } from "./infrastructure/adapters/id/uuid-id.generator.js";
import { GoogleOAuthProvider } from "./infrastructure/adapters/oauth/google-oauth.provider.js";
import { LinkedInOAuthProvider } from "./infrastructure/adapters/oauth/linkedin-oauth.provider.js";
import { OAuthClientConfig } from "./infrastructure/adapters/oauth/oauth-client-config.js";
import { OAuthProviderFactory } from "./infrastructure/adapters/oauth/oauth-provider.factory.js";
import { InMemoryUserRepository } from "./infrastructure/adapters/persistence/in-memory-user.repository.js";
import { JoseTokenService } from "./infrastructure/adapters/token/jose-token.service.js";
import type { Db } from 'mongodb';
import { MongoUserRepository } from './infrastructure/adapters/persistence/mongo/mongo-user.repository.js';
import { ensureUserIndexes } from './infrastructure/adapters/persistence/mongo/user.indexes.js';
import type { UserDocument } from './infrastructure/adapters/persistence/mongo/user.document.js';

export interface AuthModuleConfig {
jwtSecret: string;
  jwtExpiresInSeconds: number;
  google: OAuthClientConfig;
  linkedin: OAuthClientConfig;
}


export async function createAuthModule(config: AuthModuleConfig, db: Db) {
    const users = db.collection<UserDocument>('users');
    await ensureUserIndexes(users);

  // Adapters (driven)
    const userRepository = new MongoUserRepository(users);
    const idGenerator = new UuidIdGenerator();

    const tokenService = new JoseTokenService(config.jwtSecret, config.jwtExpiresInSeconds)
    const providerFactory = new OAuthProviderFactory([
        new GoogleOAuthProvider(config.google),
        new LinkedInOAuthProvider(config.linkedin),
    ])

    return{
        authenticateWithSocial: new AuthenticateWithSocialUseCase(
            providerFactory,
            userRepository,
            tokenService,
            idGenerator
        ),
        getAuthorizationUrl: new GetAuthorizationUrlUseCase(providerFactory),
        getCurrentUser: new GetCurrentUserUseCase(userRepository),
        tokenService
    }
}

