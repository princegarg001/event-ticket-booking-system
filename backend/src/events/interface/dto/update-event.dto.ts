import { PartialType } from '@nestjs/swagger';
import { CreateEventDto } from './create-event.dto';

/** Every field optional; only the fields present are changed. */
export class UpdateEventDto extends PartialType(CreateEventDto) {}
