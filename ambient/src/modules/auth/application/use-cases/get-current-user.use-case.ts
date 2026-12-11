import { Role } from "../../domain/value-object/role.vo.js"
import { UserNotFoundError } from "../errors/application.errors.js"
import { UserRepositoryPort } from "../ports/user-repository.port.js"

export interface GetCurrentUserOutput {
    id: string
    email: string
    name:string
    role: Role
}

export class GetCurrentUserUseCase {
    constructor(private readonly userRepository: UserRepositoryPort) {}

    async execute(input: {userID: string}): Promise<GetCurrentUserOutput> {
        const user = await this.userRepository.findById(input.userID)
        if(!user) throw new UserNotFoundError()
        return { id: user.id, email: user.email, name: user.name, role: user.role };
    }
}