import { Controller, type INestApplication, Post } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { configureHttp } from '../../shared/interface/configure-http';
import type * as AuthThrottleModule from './auth-throttle';

describe('AuthThrottle', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.AUTH_THROTTLE_LIMIT = '3';
    // The decorator reads its budget when the class is declared, so load it fresh here.
    const { AuthThrottle } = jest.requireActual<typeof AuthThrottleModule>('./auth-throttle');

    @Controller('auth')
    class FakeAuthController {
      @AuthThrottle()
      @Post('login')
      login() {
        return { ok: true };
      }
    }

    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 1000 }])],
      controllers: [FakeAuthController],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureHttp(app);
    await app.init();
  });

  afterAll(async () => {
    delete process.env.AUTH_THROTTLE_LIMIT;
    await app.close();
  });

  it('allows a few attempts, then answers 429 as a problem document', async () => {
    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer()).post('/auth/login').expect(201);
    }

    const res = await request(app.getHttpServer()).post('/auth/login').expect(429);

    expect(res.body.code).toBe('TOO_MANY_REQUESTS');
    expect(res.headers['retry-after']).toBeDefined();
  });
});
