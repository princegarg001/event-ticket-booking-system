/**
 * The category of a broken rule. Kinds are transport-agnostic: the HTTP layer maps
 * them to status codes in one place, so the domain never imports anything from HTTP.
 */
export type DomainErrorKind =
  'validation' | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'rule_violation';

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
  /** Stable, machine-readable identifier clients can branch on, e.g. `INSUFFICIENT_SEATS`. */
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidValueError extends DomainError {
  readonly kind = 'validation';
  readonly code = 'INVALID_VALUE';
}

/**
 * A write lost a race with another write. Retryable: re-reading current state and
 * re-applying the rules either succeeds or produces the precise business error.
 */
export abstract class ConcurrencyConflictError extends DomainError {
  readonly kind = 'conflict';
}
