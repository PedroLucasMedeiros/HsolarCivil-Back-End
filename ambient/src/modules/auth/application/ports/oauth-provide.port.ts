import type { SocialProvider } from "../../domain/entities/user.entity";

export interface SocialProfile{
    provider: SocialProvider;
    providerIdUser: string
    email: string
    name: string
}

export interface OAuthProviderPort {
    readonly name: SocialProvider;
    getAuthorizationUrl(state:string): string;
    authenticate(authorizationCode: string): Promise<SocialProfile>
}