import { User } from "../../domain/entities/user.entity"
import type { Role } from "../../domain/value-object/role.vo"
import type { IdGeneratorPort } from "../ports/id-generator.port"
import type { OAuthProviderFactoryPort } from "../ports/oauth-provider-factory.port"
import type { SocialProfile } from "../ports/oauth-provide.port"
import type { TokenServicePort } from "../ports/token-service.port"
import type { UserRepositoryPort } from "../ports/user-repository.port"

export interface AuthenticateWithSocialInput {
    provider: string;
    authorizationCode: string;
}

export interface AuthenticateWithSocialOutPut{
    accessToken: string;
    user: {id:string; email:string; name:string; role:Role}
}

export class AuthenticateWithSocialUseCase {
    constructor(
        private readonly providerFactory: OAuthProviderFactoryPort,
        private readonly userRepository: UserRepositoryPort,
        private readonly tokenService: TokenServicePort,
        private readonly idGenerator: IdGeneratorPort,
    ){}

    async execute(input: AuthenticateWithSocialInput): Promise<AuthenticateWithSocialOutPut> {
        const provider = this.providerFactory.create(input.provider);
        const profile = await provider.authenticate(input.authorizationCode);

        const user = 
            (await this.userRepository.findByProvide(profile.provider, profile.providerIdUser)) ??
            (await this.registerNewUser(profile));


        const accessToken = await this.tokenService.sign({ sub: user.id, role: user.role });

        return {
        accessToken,
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        };
    }

    private async registerNewUser(profile: SocialProfile): Promise<User>{
        const user = User.create({
              id: this.idGenerator.generate(),
              email: profile.email,
              name: profile.name,
              provider: profile.provider,
              providerUserId: profile.providerIdUser,

        })

        const existingAdmin = await this.userRepository.findAdmin();
        if (!existingAdmin) {
        user.promoteToAdmin();
    }

        await this.userRepository.save(user);
        return user;
    }
}