import type { OAuthProviderFactoryPort } from "../ports/oauth-provider-factory.port.js";

export interface GetAuthorizationUrlInput {
    provider: string
    state: string
}

export class GetAuthorizationUrlUseCase {
    constructor(private readonly providerFactory: OAuthProviderFactoryPort){}

    execute(input: GetAuthorizationUrlInput): string{
        return this.providerFactory.create(input.provider).getAuthorizationUrl(input.state)
    }
}