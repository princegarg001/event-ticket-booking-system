/** Mirrors the API's read models. Money is always integer minor units (cents). */

export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface LoginResult {
  accessToken: string;
  user: User;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: string;
  priceCents: number;
  totalSeats: number;
  availableSeats: number;
  soldOut: boolean;
}

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  eventId: string;
  event: { id: string; code: string; name: string; venue: string; startsAt: string };
  tickets: number;
  unitPriceCents: number;
  totalCents: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt: string | null;
  cancellable: boolean;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  limit?: number;
  offset?: number;
}

export interface EventInput {
  code: string;
  name: string;
  description?: string;
  venue: string;
  category: string;
  startsAt: string;
  priceCents: number;
  totalSeats: number;
}

export interface FieldError {
  field: string;
  messages: string[];
}

/** RFC 9457 problem document, as produced by the API's global filter. */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  errors?: FieldError[];
}
