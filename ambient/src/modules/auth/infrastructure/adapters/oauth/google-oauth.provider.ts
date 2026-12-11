import type { OAuthProviderPort, SocialProfile } from "../../../application/ports/oauth-provide.port.js";
import { OAuthAuthenticationError } from "../../../application/errors/application.errors.js";
import type { OAuthClientConfig } from "./oauth-client-config.js";

interface GoogleUserInfo {
    sub: string;
    email?: string;
    email_verified?: boolean;
    name?:string;
}

export class GoogleOAuthProvider implements OAuthProviderPort {
    readonly name = 'google' as const;

    private static readonly AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
    private static readonly TOKEN_URL = 'https://oauth2.googleapis.com/token';
    private static readonly USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

    constructor(private readonly config: OAuthClientConfig){}

    getAuthorizationUrl(state: string): string {
        const params = new URLSearchParams({
            client_id: this.config.clientID,
            redirect_uri: this.config.redirectUri,
            response_type: 'code',
            scope: 'opne id email profile',
            state,
        })
        return `${GoogleOAuthProvider.AUTH_URL}?${params}`;
    }


  async authenticate(authorizationCode: string): Promise<SocialProfile> {
    const tokenResponse = await fetch(GoogleOAuthProvider.TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: authorizationCode,
        client_id: this.config.clientID,
        client_secret: this.config.clientSecret,
        redirect_uri: this.config.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    if(!tokenResponse.ok) {
        throw new OAuthAuthenticationError(this.name, 'could not exchange authorization code')
    }
    const {access_token} = (await tokenResponse.json()) as { access_token: string}

    const infoResponse =  await fetch(GoogleOAuthProvider.USERINFO_URL, {
        headers: {Authorization: `Bearer {access_token}`}
    })
    if (!infoResponse.ok) {
      throw new OAuthAuthenticationError(this.name, 'could not fetch user profile');
    }
    const info = (await infoResponse.json()) as GoogleUserInfo;

    if (!info.email || !info.email_verified) {
      throw new OAuthAuthenticationError(this.name, 'email missing or not verified');
    }
     return {
      provider: 'google',
      providerIdUser: info.sub,
      email: info.email,
      name: info.name ?? info.email,
    };
    }
}