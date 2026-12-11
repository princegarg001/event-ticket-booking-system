import { EmailAlreadyRegisteredError } from '../domain/auth.errors';
import { Email } from '../domain/email';
import { toUserView, User, type UserView } from '../domain/user';
import { type PasswordHasher } from './password-hasher';
import { type UserRepository } from './user.repository';

export interface RegisterUserCommand {
  name: string;
  email: string;
  password: string;
}

export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(command: RegisterUserCommand): Promise<UserView> {
    const email = Email.of(command.email);
    if (await this.users.findByEmail(email.value)) {
      throw new EmailAlreadyRegisteredError();
    }
    const passwordHash = await this.hasher.hash(command.password);
    const user = User.register({ email, name: command.name, passwordHash });
    await this.users.create(user);
    return toUserView(user);
  }
}
