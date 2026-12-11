import { DomainError } from '../../shared/domain/domain-error';

export class EmailAlreadyRegisteredError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EMAIL_ALREADY_REGISTERED';

  constructor() {
    super('An account with this email already exists');
  }
}

/** Deliberately vague: never reveal whether the email or the password was wrong. */
export class InvalidCredentialsError extends DomainError {
  readonly kind = 'unauthorized';
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('Invalid email or password');
  }
}

export class UserNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'USER_NOT_FOUND';

  constructor() {
    super('User not found');
  }
}
