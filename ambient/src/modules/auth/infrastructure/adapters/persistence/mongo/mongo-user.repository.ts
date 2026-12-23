import { MongoServerError, type Collection } from 'mongodb';
import type { User, SocialProvider } from '../../../../domain/entities/user.entity.js';
import { Role } from '../../../../domain/value-object/role.vo.js';
import { AdminAlreadyExistsError } from '../../../../domain/errors/domain.errors.js';
import { UserAlreadyRegisteredError } from '../../../../application/errors/application.errors.js';
import type { UserRepositoryPort } from '../../../../application/ports/user-repository.port.js';
import type { UserDocument } from './user.document.js';
import { toDocument, toDomain } from './user.mapper.js';

const DUPLICATE_KEY = 11000;

export class MongoUserRepository implements UserRepositoryPort {
  constructor(private readonly users: Collection<UserDocument>) {}

  async findById(id: string): Promise<User | null> {
    const doc = await this.users.findOne({ _id: id });
    return doc ? toDomain(doc) : null;
  }

  async findByProvide(provider: SocialProvider, providerUserId: string): Promise<User | null> {
    const doc = await this.users.findOne({ provider, providerUserId });
    return doc ? toDomain(doc) : null;
  }

  async findAdmin(): Promise<User | null> {
    const doc = await this.users.findOne({ role: Role.ADMIN });
    return doc ? toDomain(doc) : null;
  }

  async save(user: User): Promise<void> {
    const { _id, ...replacement } = toDocument(user);
    try {
      await this.users.replaceOne({ _id }, replacement, { upsert: true });
    } catch (error) {
      throw this.translate(error);
    }
  }

  // O driver fala "chave duplicada"; o núcleo fala em termos de negócio.
  private translate(error: unknown): unknown {
    if (!(error instanceof MongoServerError) || error.code !== DUPLICATE_KEY) {
      return error;
    }

    const violatedKeys = Object.keys(error.keyPattern ?? {}).sort().join(',');

    if (violatedKeys === 'role') return new AdminAlreadyExistsError();
    if (violatedKeys === 'provider,providerUserId') return new UserAlreadyRegisteredError();

    return error;
  }
}