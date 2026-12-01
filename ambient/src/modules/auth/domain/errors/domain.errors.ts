export class DomainError extends Error{
    constructor(menssage: string){
        super(menssage);
        this.name = this.constructor.name;
    }
}

export class AdminAlreadyExistsError extends DomainError {
    constructor() {
        super('An ADMIN already exists')
    }
}

export class InvalidEmailError extends DomainError {
    constructor(email:string){
        super(`Invalid email: ${email}`);
    }
}
