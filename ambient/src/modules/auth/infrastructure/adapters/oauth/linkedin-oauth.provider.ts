import type { OAuthProviderPort, SocialProfile} from '../../../application/ports/oauth-provide.port.js';
import { OAuthAuthenticationError } from '../../../application/errors/application.errors.js';
import type { OAuthClientConfig } from './oauth-client-config.js';

interface LinkedInUserInfo {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
}

export class LinkedInOAuthProvider implements OAuthProviderPort {
  readonly name = 'linkedin' as const;

  private static readonly AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
  private static readonly TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
  private static readonly USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';

  constructor(private readonly config: OAuthClientConfig) {}

  getAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientID,
      redirect_uri: this.config.redirectUri,
      response_type: 'code',
      scope: 'openid profile email',
      state,
    });
    return `${LinkedInOAuthProvider.AUTH_URL}?${params}`;
  }

  async authenticate(authorizationCode: string): Promise<SocialProfile> {
    const tokenResponse = await fetch(LinkedInOAuthProvider.TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: authorizationCode,
        client_id: this.config.clientID,
        client_secret: this.config.clientSecret,
        redirect_uri: this.config.redirectUri,
      }),
    });
    if (!tokenResponse.ok) {
      throw new OAuthAuthenticationError(this.name, 'could not exchange authorization code');
    }
    const { access_token } = (await tokenResponse.json()) as { access_token: string };

    const infoResponse = await fetch(LinkedInOAuthProvider.USERINFO_URL, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!infoResponse.ok) {
      throw new OAuthAuthenticationError(this.name, 'could not fetch user profile');
    }
    const info = (await infoResponse.json()) as LinkedInUserInfo;

    if (!info.email || !info.email_verified) {
      throw new OAuthAuthenticationError(this.name, 'email missing or not verified');
    }

    return {
      provider: 'linkedin',
      providerIdUser: info.sub,
      email: info.email,
      name: info.name ?? info.email,
    };
  }
}