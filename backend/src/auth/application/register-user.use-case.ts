import { hash } from 'bcryptjs';
import { Email } from '../domain/email';
import { toUserView, User, type UserView } from '../domain/user';
import { type UserRepository } from './user.repository';

export interface RegisterUserCommand {
  name: string;
  email: string;
  password: string;
}

export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly options: { saltRounds: number },
  ) {}

  async execute(command: RegisterUserCommand): Promise<UserView> {
    const email = Email.of(command.email);
    const passwordHash = await hash(command.password, this.options.saltRounds);
    const user = User.register({ email, name: command.name, passwordHash });
    await this.users.create(user);
    return toUserView(user);
  }
}
