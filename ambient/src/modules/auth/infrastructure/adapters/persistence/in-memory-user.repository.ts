import type { User, SocialProvider } from "../../../domain/entities/user.entity.js";
import type { UserRepositoryPort } from "../../../application/ports/user-repository.port.js";
import { AdminAlreadyExistsError } from '../../../domain/errors/domain.errors.js';
import { UserAlreadyRegisteredError } from '../../../application/errors/application.errors.js';

export class InMemoryUserRepository implements UserRepositoryPort {
    private readonly users = new Map<string, User>();

    async findById(id: string): Promise<User | null> {
       return this.users.get(id) ?? null;
    }
    
    async findByProvide(provider: SocialProvider, providerUserId: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.provider === provider && user.providerUserId === providerUserId) return user;
    }
    return null;
  }

    async findAdmin(): Promise<User | null> {
        for(const user of this.users.values()){
            if(user.isAdmin()) return user;
    }
    return null
    }

    async save(user: User): Promise<void> {
      for (const other of this.users.values()) {
        if (other.id === user.id) continue;
        if (user.isAdmin() && other.isAdmin()) throw new AdminAlreadyExistsError();
        if (other.provider === user.provider && other.providerUserId === user.providerUserId) {
          throw new UserAlreadyRegisteredError();
        }
      }
      this.users.set(user.id, user);
    }
  }