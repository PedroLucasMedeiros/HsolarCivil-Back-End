import type { OAuthProviderFactoryPort } from '../../../application/ports/oauth-provider-factory.port.js';
import type { OAuthProviderPort } from '../../../application/ports/oauth-provide.port.js';
import { UnsupportedProviderError } from '../../../application/errors/application.errors.js';

export class OAuthProviderFactory implements OAuthProviderFactoryPort {
  private readonly providers: Map<string, OAuthProviderPort>;

  constructor(providers: OAuthProviderPort[]) {
    this.providers = new Map(providers.map((provider) => [provider.name, provider]));
  }

  create(provider: string): OAuthProviderPort {
    const found = this.providers.get(provider.toLowerCase());
    if (!found) throw new UnsupportedProviderError(provider);
    return found;
  }
}