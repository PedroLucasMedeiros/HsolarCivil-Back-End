export class UnsupportedProviderError extends Error {
  constructor(provider: string) {
    super(`Unsupported OAuth provider: ${provider}`);
    this.name = 'UnsupportedProviderError';
  }
}

export class OAuthAuthenticationError extends Error{
  constructor(provider: string, reason: string){
    super(`Authentication with ${provider} failed cause: ${reason}`)
    this.name = 'OAuthAuthenticationError'
  }
}

export class InvalidTokenError extends Error {
  constructor() {
    super('Invalid or expired Token')
    this.name = 'InvalidTokenError'
  }
}