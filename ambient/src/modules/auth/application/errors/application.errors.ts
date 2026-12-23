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

export class UserNotFoundError extends Error {
  constructor(){
    super('User not found')
    this.name = 'UserNotFoundError'
  }
}

export class ForbiddenError extends Error {
  constructor() {
    super('You do not have permission to access this resouce')
    this.name = 'ForbiddenError';
  }
}

export class UserAlreadyRegisteredError extends Error {
  constructor() {
    super('A user with this social identity is already registered.');
    this.name = 'UserAlreadyRegisteredError';
  }
}