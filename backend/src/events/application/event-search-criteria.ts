/** Typed search filters. All optional filters combine with AND; ranges are inclusive. */
export interface EventSearchCriteria {
  /** Only events starting strictly after this instant (the use case sets it to "now"). */
  startsAfter: Date;
  /** Case-insensitive substring of the name. */
  name?: string;
  /** Case-insensitive substring of the venue. */
  venue?: string;
  /** Exact category, case-insensitive. */
  category?: string;
  from?: Date;
  to?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}
