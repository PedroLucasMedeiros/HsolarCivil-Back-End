import { User } from '../../../../domain/entities/user.entity.js';
import type { UserDocument } from './user.document.js';

export function toDocument(user: User): UserDocument {
  return {
    _id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider,
    providerUserId: user.providerUserId,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function toDomain(doc: UserDocument): User {
  return User.restore({
    id: doc._id,
    email: doc.email,
    name: doc.name,
    provider: doc.provider,
    providerUserId: doc.providerUserId,
    role: doc.role,
    createdAt: doc.createdAt,
  });
}