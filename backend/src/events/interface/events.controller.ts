import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/interface/public.decorator';
import { Roles } from '../../auth/interface/roles.decorator';
import { type Page } from '../../shared/application/page';
import { SearchEventsQuery } from './dto/search-events.query';
import { AddSeats } from '../application/add-seats.use-case';
import { CreateEvent } from '../application/create-event.use-case';
import { DeleteEvent } from '../application/delete-event.use-case';
import { type EventView } from '../application/event.view';
import { GetEvent } from '../application/get-event.use-case';
import { SearchEvents } from '../application/search-events.use-case';
import { UpdateEvent } from '../application/update-event.use-case';
import { AddSeatsDto } from './dto/add-seats.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@ApiTags('events')
@ApiBearerAuth()
@Controller('events')
export class EventsController {
  constructor(
    private readonly searchEvents: SearchEvents,
    private readonly getEvent: GetEvent,
    private readonly createEvent: CreateEvent,
    private readonly updateEvent: UpdateEvent,
    private readonly deleteEvent: DeleteEvent,
    private readonly addSeats: AddSeats,
  ) {}

  @Public()
  @Get()
  search(@Query() query: SearchEventsQuery): Promise<Page<EventView>> {
    return this.searchEvents.execute(query.toFilters(), query.toPageRequest());
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<EventView> {
    return this.getEvent.execute(id);
  }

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

  @Roles('ADMIN')
  @Post(':id/seats')
  @HttpCode(HttpStatus.OK)
  addSeatsTo(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AddSeatsDto): Promise<EventView> {
    return this.addSeats.execute(id, dto.count);
  }
}
