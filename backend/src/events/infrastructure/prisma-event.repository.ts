import { Injectable } from '@nestjs/common';
import { type Event as EventRow, Prisma } from '@prisma/client';
import { type Page, type PageRequest } from '../../shared/application/page';
import { Money } from '../../shared/domain/money';
import { isUniqueViolation } from '../../shared/infrastructure/prisma/prisma-errors';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { type EventSearchCriteria } from '../application/event-search-criteria';
import { type EventRepository } from '../application/event.repository';
import { Event } from '../domain/event';
import { EventCode } from '../domain/event-code';
import {
  EventAlreadyStartedError,
  EventCodeTakenError,
  EventConcurrentlyModifiedError,
  EventNotFoundError,
} from '../domain/event.errors';

@Injectable()
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByCode(code: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { code: code.toUpperCase() } });
    return row ? toDomain(row) : null;
  }

  async create(event: Event): Promise<void> {
    try {
      await this.prisma.event.create({ data: toRow(event) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new EventCodeTakenError(event.code.value);
      throw error;
    }
  }

  async update(event: Event): Promise<void> {
    const { id, version, ...data } = toRow(event);
    try {
      // Compare-and-swap on the version we read: a concurrent booking or edit makes it miss.
      const { count } = await this.prisma.event.updateMany({
        where: { id, version },
        data: { ...data, version: { increment: 1 } },
      });
      if (count === 1) return;
    } catch (error) {
      if (isUniqueViolation(error)) throw new EventCodeTakenError(event.code.value);
      throw error;
    }
    throw await this.explainMiss(id);
  }

  async delete(event: Event): Promise<void> {
    const { count } = await this.prisma.event.deleteMany({
      where: { id: event.id, version: event.version },
    });
    if (count === 1) return;
    throw await this.explainMiss(event.id);
  }

  async addSeats(eventId: string, count: number, now: Date): Promise<Event> {
    const { count: updated } = await this.prisma.event.updateMany({
      where: { id: eventId, startsAt: { gt: now } },
      data: {
        totalSeats: { increment: count },
        availableSeats: { increment: count },
        version: { increment: 1 },
      },
    });
    const row = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!row) throw new EventNotFoundError();
    if (updated === 0) throw new EventAlreadyStartedError();
    return toDomain(row);
  }

  async hasActiveBookings(eventId: string): Promise<boolean> {
    const booking = await this.prisma.booking.findFirst({
      where: { eventId, status: 'CONFIRMED' },
      select: { id: true },
    });
    return booking !== null;
  }

  async search(criteria: EventSearchCriteria, page: PageRequest): Promise<Page<Event>> {
    const where = toWhere(criteria);
    // REPEATABLE READ gives both statements one snapshot, so a page and its total always agree.
    const [rows, total] = await this.prisma.$transaction(
      [
        this.prisma.event.findMany({
          where,
          orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
          take: page.limit,
          skip: page.offset,
        }),
        this.prisma.event.count({ where }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    return { items: rows.map(toDomain), total, ...page };
  }

  /** A conditional write matched no row: either the event is gone or its version moved on. */
  private async explainMiss(id: string): Promise<Error> {
    const stillExists = (await this.prisma.event.count({ where: { id } })) > 0;
    return stillExists ? new EventConcurrentlyModifiedError() : new EventNotFoundError();
  }
}

function toWhere(c: EventSearchCriteria): Prisma.EventWhereInput {
  // `contains` + insensitive compiles to ILIKE, which the pg_trgm GIN indexes serve.
  const text = (value?: string) =>
    value === undefined
      ? undefined
      : { contains: escapeLike(value), mode: Prisma.QueryMode.insensitive };
  return {
    startsAt: { gt: c.startsAfter, gte: c.from, lte: c.to },
    name: text(c.name),
    venue: text(c.venue),
    category: c.category?.toLowerCase(),
    priceCents: { gte: c.minPriceCents, lte: c.maxPriceCents },
  };
}

/**
 * Prisma passes `contains` straight into a LIKE pattern without escaping, so a search for "%"
 * would match everything. Escape the LIKE metacharacters (backslash is PostgreSQL's default).
 */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function toDomain(row: EventRow): Event {
  return Event.restore({
    id: row.id,
    code: EventCode.of(row.code),
    name: row.name,
    description: row.description,
    venue: row.venue,
    category: row.category,
    startsAt: row.startsAt,
    price: Money.ofCents(row.priceCents),
    totalSeats: row.totalSeats,
    availableSeats: row.availableSeats,
    version: row.version,
  });
}

function toRow(event: Event) {
  const s = event.snapshot();
  return {
    id: s.id,
    code: s.code.value,
    name: s.name,
    description: s.description,
    venue: s.venue,
    category: s.category,
    startsAt: s.startsAt,
    priceCents: s.price.cents,
    totalSeats: s.totalSeats,
    availableSeats: s.availableSeats,
    version: s.version,
  };
}
