import type { Collection } from 'mongodb';
import type { UserDocument } from './user.document.js';

export const USER_INDEXES = {
  singleAdmin: 'uniq_single_admin',
  providerIdentity: 'uniq_provider_identity',
  email: 'idx_email',
} as const;

export async function ensureUserIndexes(users: Collection<UserDocument>): Promise<void> {
  await users.createIndexes([
    {
      key: { role: 1 },
      name: USER_INDEXES.singleAdmin,
      unique: true,
      partialFilterExpression: { role: 'ADMIN' },
    },
    {
      key: { provider: 1, providerUserId: 1 },
      name: USER_INDEXES.providerIdentity,
      unique: true,
    },
    {
      key: { email: 1 },
      name: USER_INDEXES.email,
    },
  ]);
}