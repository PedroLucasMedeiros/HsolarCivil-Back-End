import { User } from "../../domain/entities/user.entity.js"
import type { Role } from "../../domain/value-object/role.vo.js"
import type { IdGeneratorPort } from "../ports/id-generator.port.js"
import type { OAuthProviderFactoryPort } from "../ports/oauth-provider-factory.port.js"
import type { SocialProfile } from "../ports/oauth-provide.port.js"
import type { TokenServicePort } from "../ports/token-service.port.js"
import type { UserRepositoryPort } from "../ports/user-repository.port.js"


// lembre-se: Uma interface não cria nada que roda no código; ela apenas desenha o molde de como um objeto deve parecer.
export interface AuthenticateWithSocialInput {
    provider: string;
    authorizationCode: string;
}

export interface AuthenticateWithSocialOutPut{
    accessToken: string;
    user: {id:string; email:string; name:string; role:Role}
}

//  private readonly: é um jeito encurtado de o type script escrever em um construtor

// // Jeito longo:
// class Carro {
//   private readonly marca: string;
//   constructor(marca: string) {
//     this.marca = marca;
//   }
// }

// // Jeito curto do TypeScript (faz exatamente a mesma coisa!):
// class Carro {
//   constructor(private readonly marca: string) {}
// }
export class AuthenticateWithSocialUseCase {
    constructor(
        private readonly providerFactory: OAuthProviderFactoryPort,
        private readonly userRepository: UserRepositoryPort,
        private readonly tokenService: TokenServicePort,
        private readonly idGenerator: IdGeneratorPort,
    ){}

    // lembre-se que funções são apenas processamento de parametors diante de um contexto
    async execute(input: AuthenticateWithSocialInput): Promise<AuthenticateWithSocialOutPut> {// aquei é a exec da interface AuthenticateWithSocialOutPut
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