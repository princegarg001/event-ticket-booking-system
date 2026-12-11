import { InvalidCredentialsError } from '../domain/auth.errors';
import { Email } from '../domain/email';
import { toUserView, type UserView } from '../domain/user';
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

/**
 * A valid bcrypt hash of a random string. Verifying against it when the email is unknown
 * keeps response time the same either way, so timing does not reveal registered emails.
 */
const TIMING_DECOY_HASH = '$2b$12$HgryVx.ynzTKCssVYiiC1.1qmXAuyLIcZRN2osU9WuDBBbSzXYxOa';

export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(command: LoginCommand): Promise<LoginResult> {
    const user = await this.findUser(command.email);
    const passwordMatches = await this.hasher.verify(
      command.password,
      user?.passwordHash ?? TIMING_DECOY_HASH,
    );
    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }
    const accessToken = await this.tokens.issue({ sub: user.id, role: user.role });
    return { accessToken, user: toUserView(user) };
  }

  private async findUser(rawEmail: string) {
    try {
      return await this.users.findByEmail(Email.of(rawEmail).value);
    } catch {
      return null; // a malformed email simply cannot match an account
    }
  }
}
