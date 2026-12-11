import { randomUUID } from 'node:crypto';
import { type Email } from './email';

export type Role = 'USER' | 'ADMIN';

export interface UserProps {
  id: string;
  email: Email;
  name: string;
  passwordHash: string;
  role: Role;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  static register(input: { email: Email; name: string; passwordHash: string }): User {
    return new User({ id: randomUUID(), role: 'USER', ...input, name: input.name.trim() });
  }

  static restore(props: UserProps): User {
    return new User({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get email(): Email {
    return this.props.email;
  }
  get name(): string {
    return this.props.name;
  }
  get passwordHash(): string {
    return this.props.passwordHash;
  }
  get role(): Role {
    return this.props.role;
  }
  get isAdmin(): boolean {
    return this.props.role === 'ADMIN';
  }
}

/** What leaves the application layer: never the password hash. */
export interface UserView {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export function toUserView(user: User): UserView {
  return { id: user.id, email: user.email.value, name: user.name, role: user.role };
}
