export const CLOCK = Symbol('Clock');

/** Time is a dependency: injecting it keeps every time-based rule deterministic in tests. */
export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
