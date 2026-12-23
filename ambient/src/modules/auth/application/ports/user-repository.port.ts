import type { User,SocialProvider } from "../../domain/entities/user.entity.js";
import { Role } from "../../domain/value-object/role.vo.js";

export interface UserRepositoryPort{
    findById(id:string): Promise<User|null>;
    findByProvide(provider: SocialProvider, providerUserId:string): Promise<User | null>;
    findAdmin(): Promise<User | null>;
    /**
   * Cria ou atualiza o usuário (upsert por id).
   * @throws AdminAlreadyExistsError     se o usuário é ADMIN e já existe outro ADMIN.
   * @throws UserAlreadyRegisteredError  se outro usuário já tem a mesma identidade social.
   */
    save(user: User): Promise<void>
}