import { DomainError } from '../../shared/domain/domain-error';

export class EmailAlreadyRegisteredError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EMAIL_ALREADY_REGISTERED';

  constructor() {
    super('An account with this email already exists');
  }
}
