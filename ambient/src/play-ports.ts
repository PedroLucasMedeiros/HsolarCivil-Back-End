import { randomUUID } from 'node:crypto';
import type { IdGeneratorPort } from './modules/auth/application/ports/id-generator.port.js'; 
class UuidGenerator implements IdGeneratorPort{
    generate(): string {
        return randomUUID()
    }
}

class FixedIdGenerator implements IdGeneratorPort{
    generate(): string {
        return 'id-fixo';
    }
}

const generators: IdGeneratorPort[] = [new UuidGenerator, new FixedIdGenerator]
generators.forEach((g) => console.log(g.generate()))