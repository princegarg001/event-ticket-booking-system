import { Injectable } from '@nestjs/common';
import { type Booking as BookingRow } from '@prisma/client';
import { Money } from '../../shared/domain/money';
import { isUniqueViolation } from '../../shared/infrastructure/prisma/prisma-errors';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { type BookingRepository } from '../application/booking.repository';
import { Booking } from '../domain/booking';
import {
  DuplicateIdempotencyKeyError,
  SeatReservationConflictError,
} from '../domain/booking.errors';
import { TicketCount } from '../domain/ticket-count';

@Injectable()
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The heart of overselling protection: ONE statement. The CTE decrements the seats only if
   * the guard still holds (enough seats, not started, same price), and the INSERT only runs
   * for the row that UPDATE actually changed. Row-level locking serialises concurrent
   * bookings on the same event; PostgreSQL re-checks the guard against the latest row, so
   * the last seats can never be sold twice. A failed INSERT rolls the decrement back with it.
   */
  async placeWithSeatReservation(booking: Booking): Promise<void> {
    const b = booking.snapshot();
    const inserted = await this.prisma.$executeRaw`
      WITH reserved AS (
        UPDATE events
           SET available_seats = available_seats - ${b.tickets.value}::int,
               version         = version + 1,
               updated_at      = now()
         WHERE id = ${b.eventId}::uuid
           AND available_seats >= ${b.tickets.value}::int
           AND starts_at > ${b.createdAt}::timestamptz
           AND price_cents = ${b.unitPrice.cents}::int
        RETURNING id
      )
      INSERT INTO bookings
        (id, user_id, event_id, ticket_count, unit_price_cents, total_cents,
         status, idempotency_key, created_at)
      SELECT ${b.id}::uuid, ${b.userId}::uuid, reserved.id, ${b.tickets.value}::int,
             ${b.unitPrice.cents}::int, ${b.total.cents}::int, 'CONFIRMED'::"BookingStatus",
             ${b.idempotencyKey}::varchar, ${b.createdAt}::timestamptz
        FROM reserved`.catch((error: unknown) => {
      // The only unique index a new booking can hit is (user_id, idempotency_key).
      throw isUniqueViolation(error) ? new DuplicateIdempotencyKeyError() : error;
    });
    if (inserted !== 1) throw new SeatReservationConflictError();
  }

  async findByIdempotencyKey(userId: string, key: string): Promise<Booking | null> {
    const row = await this.prisma.booking.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey: key } },
    });
    return row ? toDomain(row) : null;
  }

  async findById(id: string): Promise<Booking | null> {
    const row = await this.prisma.booking.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }
}

export function toDomain(row: BookingRow): Booking {
  return Booking.restore({
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: TicketCount.of(row.ticketCount),
    unitPrice: Money.ofCents(row.unitPriceCents),
    total: Money.ofCents(row.totalCents),
    status: row.status,
    createdAt: row.createdAt,
    cancelledAt: row.cancelledAt,
    idempotencyKey: row.idempotencyKey,
  });
}
