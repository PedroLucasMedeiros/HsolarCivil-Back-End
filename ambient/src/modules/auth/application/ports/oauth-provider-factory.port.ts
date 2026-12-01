import type { SocialProvider } from "../../domain/entities/user.entity";
import type { OAuthProviderPort } from "./oauth-provide.port";

export interface OAuthProviderFactoryPort {
  create(provider: string): OAuthProviderPort;
}