import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../../auth/interface/roles.decorator';
import { CreateEvent } from '../application/create-event.use-case';
import { DeleteEvent } from '../application/delete-event.use-case';
import { type EventView } from '../application/event.view';
import { UpdateEvent } from '../application/update-event.use-case';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Controller('events')
export class EventsController {
  constructor(
    private readonly createEvent: CreateEvent,
    private readonly updateEvent: UpdateEvent,
    private readonly deleteEvent: DeleteEvent,
  ) {}

  @Roles('ADMIN')
  @Post()
  create(@Body() dto: CreateEventDto): Promise<EventView> {
    return this.createEvent.execute(dto);
  }

  @Roles('ADMIN')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateEventDto): Promise<EventView> {
    return this.updateEvent.execute(id, dto);
  }

  @Roles('ADMIN')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.deleteEvent.execute(id);
  }
}
