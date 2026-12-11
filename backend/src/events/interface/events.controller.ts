import { Body, Controller, Post } from '@nestjs/common';
import { Roles } from '../../auth/interface/roles.decorator';
import { CreateEvent } from '../application/create-event.use-case';
import { type EventView } from '../application/event.view';
import { CreateEventDto } from './dto/create-event.dto';

@Controller('events')
export class EventsController {
  constructor(private readonly createEvent: CreateEvent) {}

  @Roles('ADMIN')
  @Post()
  create(@Body() dto: CreateEventDto): Promise<EventView> {
    return this.createEvent.execute(dto);
  }
}
