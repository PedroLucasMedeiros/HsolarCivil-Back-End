import type { SocialProvider } from "../../domain/entities/user.entity.js";
import type { OAuthProviderPort } from "./oauth-provide.port.js";

export interface OAuthProviderFactoryPort {
  create(provider: string): OAuthProviderPort;
}