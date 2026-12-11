import type { User, SocialProvider } from "../../../domain/entities/user.entity.js";
import type { UserRepositoryPort } from "../../../application/ports/user-repository.port.js";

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
        this.users.set(user.id, user);
    }
}