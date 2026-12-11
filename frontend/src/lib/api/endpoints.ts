import { apiFetch } from './client';
import {
  type Booking,
  type BookingStatus,
  type EventFilters,
  type EventInput,
  type EventItem,
  type LoginResult,
  type Page,
  type User,
} from './types';

export const api = {
  auth: {
    register: (input: { name: string; email: string; password: string }) =>
      apiFetch<User>('/auth/register', { method: 'POST', body: input }),
    login: (input: { email: string; password: string }) =>
      apiFetch<LoginResult>('/auth/login', { method: 'POST', body: input }),
    me: (signal?: AbortSignal) => apiFetch<User>('/auth/me', { signal }),
  },
  events: {
    search: (filters: EventFilters, signal?: AbortSignal) =>
      apiFetch<Page<EventItem>>('/events', { query: { ...filters }, signal }),
    get: (id: string) => apiFetch<EventItem>(`/events/${id}`),
    create: (input: EventInput) => apiFetch<EventItem>('/events', { method: 'POST', body: input }),
    update: (id: string, input: Partial<EventInput>) =>
      apiFetch<EventItem>(`/events/${id}`, { method: 'PATCH', body: input }),
    remove: (id: string) => apiFetch<void>(`/events/${id}`, { method: 'DELETE' }),
    addSeats: (id: string, count: number) =>
      apiFetch<EventItem>(`/events/${id}/seats`, { method: 'POST', body: { count } }),
  },
  bookings: {
    /** The key makes the request safe to retry: the server books at most once per key. */
    create: (input: { eventId: string; tickets: number }, idempotencyKey: string) =>
      apiFetch<Booking>('/bookings', {
        method: 'POST',
        body: input,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    mine: (params: { status?: BookingStatus; limit?: number; offset?: number } = {}) =>
      apiFetch<Page<Booking>>('/bookings/me', { query: params }),
    cancel: (id: string) => apiFetch<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
  },
};
