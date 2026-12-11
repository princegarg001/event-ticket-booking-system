import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ProblemDetailsFilter } from './problem-details.filter';
import { RequestValidationError } from './request-validation.error';

/**
 * HTTP concerns shared by the real server and every HTTP-level test, so tests exercise
 * exactly the validation and error contract that production clients see.
 */
export function configureHttp(app: INestApplication): void {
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
