import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TOKEN_SERVICE } from '../application/token.service';
import { FakeTokenIssuer } from '../testing/fake-token-issuer';
import { type AuthenticatedUser, CurrentUser } from './current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './public.decorator';

@Controller('sample')
class SampleController {
  @Get('private')
  whoAmI(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @Public()
  @Get('public')
  open() {
    return { ok: true };
  }
}

describe('JwtAuthGuard (global)', () => {
  let app: INestApplication;
  const tokens = new FakeTokenIssuer();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SampleController],
      providers: [
        { provide: TOKEN_SERVICE, useValue: tokens },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('rejects a request without a bearer token', async () => {
    await request(app.getHttpServer()).get('/sample/private').expect(401);
  });

  it('rejects an invalid token', async () => {
    await request(app.getHttpServer())
      .get('/sample/private')
      .set('Authorization', 'Bearer garbage')
      .expect(401);
  });

  it('exposes the authenticated user to the handler', async () => {
    const token = await tokens.issue({ sub: 'user-42', role: 'USER' });

    const res = await request(app.getHttpServer())
      .get('/sample/private')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toEqual({ id: 'user-42', role: 'USER' });
  });

  it('lets @Public() routes through without a token', async () => {
    await request(app.getHttpServer()).get('/sample/public').expect(200, { ok: true });
  });
});
