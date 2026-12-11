import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { type Env } from './config/env.schema';
import { configureHttp } from './shared/interface/configure-http';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Behind Render/Vercel/any load balancer: trust the first proxy so rate limits see real IPs.
  app.set('trust proxy', 1);
  configureHttp(app, {
    corsOrigins: config
      .get('CORS_ORIGIN', { infer: true })
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  });

  const openApi = new DocumentBuilder()
    .setTitle('Event Ticket Booking API')
    .setDescription(
      'Browse and search events, book tickets and manage bookings. Errors use RFC 9457 ' +
        'problem details with a stable `code`. Prices are integer cents.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, openApi));

  app.enableShutdownHooks();
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`API listening on :${port} — docs at /api/docs`, 'Bootstrap');
}

void bootstrap();
