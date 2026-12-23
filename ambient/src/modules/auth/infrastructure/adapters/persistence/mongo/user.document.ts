import type { Role } from "../../../../domain/value-object/role.vo.js";
import type { SocialProvider } from "../../../../domain/entities/user.entity.js";

export interface UserDocument {
  _id: string;
  email: string;
  name: string;
  provider: SocialProvider;
  providerUserId: string;
  role: Role;
  createdAt: Date;
}