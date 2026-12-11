import { DomainError } from '../../shared/domain/domain-error';

export class EventCodeTakenError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EVENT_CODE_TAKEN';

  constructor(code: string) {
    super(`An event with code ${code} already exists`);
  }
}

export class EventNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'EVENT_NOT_FOUND';

  constructor() {
    super('Event not found');
  }
}

/** Someone else changed the event between our read and our write. Safe to retry. */
export class EventConcurrentlyModifiedError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EVENT_MODIFIED_CONCURRENTLY';

  constructor() {
    super('The event was modified by another request; please retry');
  }
}
