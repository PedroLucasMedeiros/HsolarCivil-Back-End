import { Role } from "../value-object/role.vo";
import { InvalidEmailError } from "../errors/domain.errors";

export type SocialProvider = 'google' | 'linkedin';

export interface UserProps {
  id: string;
  email: string;
  name: string;
  provider: SocialProvider;
  providerUserId: string;
  role: Role;
  createdAt: Date;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(input: Omit<UserProps, 'role' | 'createdAt'>): User {
    const email = input.email.trim().toLowerCase();
    if (!User.isValidEmail(email)) {
      throw new InvalidEmailError(input.email);
    }

    return new User({
      ...input,
      email,
      role: Role.DEFAULT, // todo usuário nasce DEFAULT
      createdAt: new Date(),
    });
  }

  static restore(props: UserProps): User {
    return new User(props); // reidratação vinda da persistência
  }

  promoteToAdmin(): void {
    this.props.role = Role.ADMIN;
  }

  isAdmin(): boolean {
    return this.props.role === Role.ADMIN;
  }

  get id() { return this.props.id; } //pega id
  get email() { return this.props.email; }//pega email
  get name() { return this.props.name; }//pega nome
  get provider() { return this.props.provider; }// pega a redesocial responsável
  get providerUserId() { return this.props.providerUserId; }// pega id do usuário no provedor expecífico
  get role() { return this.props.role; }// pega cargo
  get createdAt() { return this.props.createdAt; }// pega data de criação

  private static isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
}