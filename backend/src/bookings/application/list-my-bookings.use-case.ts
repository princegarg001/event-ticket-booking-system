import { type Clock } from '../../shared/application/clock';
import { mapPage, type Page, type PageRequest } from '../../shared/application/page';
import { type BookingStatus } from '../domain/booking';
import { type BookingRepository } from './booking.repository';
import { toBookingView, type BookingView } from './booking.view';

export class ListMyBookings {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    page: PageRequest,
    status?: BookingStatus,
  ): Promise<Page<BookingView>> {
    const now = this.clock.now();
    const result = await this.bookings.listForUser(userId, page, status);
    return mapPage(result, ({ booking, event }) => toBookingView(booking, event, now));
  }
}
