import { type INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { ProblemDetailsFilter } from './problem-details.filter';
import { RequestValidationError } from './request-validation.error';

export interface HttpOptions {
  /** Origins allowed to call the API from a browser. */
  corsOrigins?: string[];
}

/**
 * HTTP concerns shared by the real server and every HTTP-level test, so tests exercise
 * exactly the validation and error contract that production clients see.
 */
export function configureHttp(app: INestApplication, options: HttpOptions = {}): void {
  app.use(helmet());
  app.enableCors({
    origin: options.corsOrigins ?? false,
    exposedHeaders: ['Idempotent-Replayed', 'Retry-After'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key'],
    maxAge: 600,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true, // reject unknown fields such as a smuggled "role"
      transform: true,
      exceptionFactory: (errors) => RequestValidationError.fromValidationErrors(errors),
    }),
  );
  app.useGlobalFilters(new ProblemDetailsFilter());
}
