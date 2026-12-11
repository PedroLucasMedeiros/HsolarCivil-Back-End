export class InvalidOAuthStateError extends Error {
  constructor() {
    super('Invalid or missing OAuth state.');
    this.name = 'InvalidOAuthStateError';
  }
}