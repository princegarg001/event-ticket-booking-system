import { Global, Module } from '@nestjs/common';
import { CLOCK, SystemClock } from './application/clock';
import { PrismaService } from './infrastructure/prisma/prisma.service';

/** Cross-cutting infrastructure every feature module may depend on. */
@Global()
@Module({
  providers: [PrismaService, { provide: CLOCK, useClass: SystemClock }],
  exports: [PrismaService, CLOCK],
})
export class SharedModule {}
