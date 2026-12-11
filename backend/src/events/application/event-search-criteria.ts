/** What a caller may filter on. Upcoming-only is enforced by the use case, not the caller. */
export interface EventSearchCriteria {
  /** Only events starting strictly after this instant. */
  startsAfter: Date;
}
