import type { Role } from "../../domain/value-object/role.vo";

export interface TokenPayLoad {
    sub: string
    role: Role
}

export interface TokenServicePort{
    sign(payload: TokenPayLoad): Promise<string>;
    verify(token:string): Promise<TokenPayLoad>;
}