/**
 * The category of a broken rule. Kinds are transport-agnostic: the HTTP layer maps
 * them to status codes in one place, so the domain never imports anything from HTTP.
 */
export type DomainErrorKind =
  'validation' | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'rule_violation';

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
  /** Stable, machine-readable identifier clients can branch on, e.g. `EVENT_SOLD_OUT`. */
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
