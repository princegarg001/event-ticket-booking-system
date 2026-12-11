import { Module } from '@nestjs/common';
import { CLOCK, type Clock } from '../shared/application/clock';
import { CreateEvent } from './application/create-event.use-case';
import { DeleteEvent } from './application/delete-event.use-case';
import { EVENT_REPOSITORY, type EventRepository } from './application/event.repository';
import { GetEvent } from './application/get-event.use-case';
import { ListEvents } from './application/list-events.use-case';
import { UpdateEvent } from './application/update-event.use-case';
import { PrismaEventRepository } from './infrastructure/prisma-event.repository';
import { EventsController } from './interface/events.controller';

const withRepoAndClock = [EVENT_REPOSITORY, CLOCK];

@Module({
  controllers: [EventsController],
  providers: [
    { provide: EVENT_REPOSITORY, useClass: PrismaEventRepository },
    {
      provide: ListEvents,
      inject: withRepoAndClock,
      useFactory: (events: EventRepository, clock: Clock) => new ListEvents(events, clock),
    },
    {
      provide: GetEvent,
      inject: [EVENT_REPOSITORY],
      useFactory: (events: EventRepository) => new GetEvent(events),
    },
    {
      provide: CreateEvent,
      inject: withRepoAndClock,
      useFactory: (events: EventRepository, clock: Clock) => new CreateEvent(events, clock),
    },
    {
      provide: UpdateEvent,
      inject: withRepoAndClock,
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
