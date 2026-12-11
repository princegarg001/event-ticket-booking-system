import { UserNotFoundError } from '../domain/auth.errors';
import { toUserView, type UserView } from '../domain/user';
import { type UserRepository } from './user.repository';

export class GetProfile {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: string): Promise<UserView> {
    const user = await this.users.findById(userId);
    if (!user) throw new UserNotFoundError();
    return toUserView(user);
  }
}
