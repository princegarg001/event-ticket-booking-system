import { Module } from '@nestjs/common';
import { CLOCK, type Clock } from '../shared/application/clock';
import { CreateEvent } from './application/create-event.use-case';
import { DeleteEvent } from './application/delete-event.use-case';
import { EVENT_REPOSITORY, type EventRepository } from './application/event.repository';
import { UpdateEvent } from './application/update-event.use-case';
import { PrismaEventRepository } from './infrastructure/prisma-event.repository';
import { EventsController } from './interface/events.controller';

@Module({
  controllers: [EventsController],
  providers: [
    { provide: EVENT_REPOSITORY, useClass: PrismaEventRepository },
    {
      provide: CreateEvent,
      inject: [EVENT_REPOSITORY, CLOCK],
      useFactory: (events: EventRepository, clock: Clock) => new CreateEvent(events, clock),
    },
    {
      provide: UpdateEvent,
      inject: [EVENT_REPOSITORY, CLOCK],
      useFactory: (events: EventRepository, clock: Clock) => new UpdateEvent(events, clock),
    },
    {
      provide: DeleteEvent,
      inject: [EVENT_REPOSITORY],
      useFactory: (events: EventRepository) => new DeleteEvent(events),
    },
  ],
  exports: [EVENT_REPOSITORY],
})
export class EventsModule {}
