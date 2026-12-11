import { randomUUID } from 'node:crypto';
import { InvalidCredentialsError } from '../domain/auth.errors';
import { Email } from '../domain/email';
import { type User, toUserView, type UserView } from '../domain/user';
import { type PasswordHasher } from './password-hasher';
import { type TokenService } from './token.service';
import { type UserRepository } from './user.repository';

export interface LoginCommand {
  email: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  user: UserView;
}

export class LoginUser {
  /**
   * A hash of a random secret, made by the same hasher (and so the same cost) as real
   * passwords. Verifying against it when the email is unknown keeps the response time the
   * same either way, so timing cannot be used to discover which emails are registered.
   */
  private timingDecoy?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(command: LoginCommand): Promise<LoginResult> {
    const user = await this.findUser(command.email);
    const digest = user?.passwordHash ?? (await this.decoy());
    const passwordMatches = await this.hasher.verify(command.password, digest);
    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }
    const accessToken = await this.tokens.issue({ sub: user.id, role: user.role });
    return { accessToken, user: toUserView(user) };
  }

  private decoy(): Promise<string> {
    this.timingDecoy ??= this.hasher.hash(randomUUID());
    return this.timingDecoy;
  }

  private async findUser(rawEmail: string): Promise<User | null> {
    try {
      return await this.users.findByEmail(Email.of(rawEmail).value);
    } catch {
      return null; // a malformed email simply cannot match an account
    }
  }
}
