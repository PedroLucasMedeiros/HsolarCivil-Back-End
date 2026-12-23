import { User } from "../../domain/entities/user.entity.js"
import type { Role } from "../../domain/value-object/role.vo.js"
import type { IdGeneratorPort } from "../ports/id-generator.port.js"
import type { OAuthProviderFactoryPort } from "../ports/oauth-provider-factory.port.js"
import type { SocialProfile } from "../ports/oauth-provide.port.js"
import type { TokenServicePort } from "../ports/token-service.port.js"
import type { UserRepositoryPort } from "../ports/user-repository.port.js"
import { AdminAlreadyExistsError } from '../../domain/errors/domain.errors.js';
import { UserAlreadyRegisteredError } from '../errors/application.errors.js';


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

    private async registerNewUser(profile: SocialProfile): Promise<User> {
    try {
        return await this.createAndSave(profile);
    } catch (error) {
        // Outra requisição cadastrou este mesmo usuário social primeiro: reaproveita.
        if (error instanceof UserAlreadyRegisteredError) {
        const existing = await this.userRepository.findByProvide(
            profile.provider,
            profile.providerIdUser,
        );
        if (existing) return existing;
        }
        throw error;
    }
    }

    private async createAndSave(profile: SocialProfile): Promise<User> {
    const adminSlotFree = (await this.userRepository.findAdmin()) === null;

    try {
        return await this.persist(profile, adminSlotFree);
    } catch (error) {
        // Perdemos a corrida pela vaga de ADMIN: cadastra como DEFAULT.
        if (adminSlotFree && error instanceof AdminAlreadyExistsError) {
        return this.persist(profile, false);
        }
        throw error;
    }
    }

    private async persist(profile: SocialProfile, asAdmin: boolean): Promise<User> {
    const user = User.create({
        id: this.idGenerator.generate(),
        email: profile.email,
        name: profile.name,
        provider: profile.provider,
        providerUserId: profile.providerIdUser,
    });
    if (asAdmin) user.promoteToAdmin();

    await this.userRepository.save(user);
    return user;
    }
}