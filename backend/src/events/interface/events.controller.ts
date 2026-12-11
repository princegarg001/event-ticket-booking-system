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
import { Public } from '../../auth/interface/public.decorator';
import { Roles } from '../../auth/interface/roles.decorator';
import { type Page } from '../../shared/application/page';
import { PageQueryDto } from '../../shared/interface/page-query.dto';
import { CreateEvent } from '../application/create-event.use-case';
import { DeleteEvent } from '../application/delete-event.use-case';
import { type EventView } from '../application/event.view';
import { GetEvent } from '../application/get-event.use-case';
import { ListEvents } from '../application/list-events.use-case';
import { UpdateEvent } from '../application/update-event.use-case';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

@Controller('events')
export class EventsController {
  constructor(
    private readonly listEvents: ListEvents,
    private readonly getEvent: GetEvent,
    private readonly createEvent: CreateEvent,
    private readonly updateEvent: UpdateEvent,
    private readonly deleteEvent: DeleteEvent,
  ) {}

  @Public()
  @Get()
  list(@Query() query: PageQueryDto): Promise<Page<EventView>> {
    return this.listEvents.execute(query.toPageRequest());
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
}
