import type { User,SocialProvider } from "../../domain/entities/user.entity.js";
import { Role } from "../../domain/value-object/role.vo.js";

export interface UserRepositoryPort{
    findById(id:string): Promise<User|null>;
    findByProvide(provider: SocialProvider, providerUserId:string): Promise<User | null>;
    findAdmin(): Promise<User | null>;
    save(user: User): Promise<void>
}