import { Controller, Delete, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TOKEN_SERVICE } from '../application/token.service';
import { FakeTokenIssuer } from '../testing/fake-token-issuer';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

@Controller('things')
class ThingsController {
  @Get()
  list() {
    return [];
  }

  @Roles('ADMIN')
  @Delete()
  purge() {
    return { purged: true };
  }
}

describe('RolesGuard (global, after JwtAuthGuard)', () => {
  let app: INestApplication;
  const tokens = new FakeTokenIssuer();
  const bearer = async (role: 'USER' | 'ADMIN') =>
    `Bearer ${await tokens.issue({ sub: `${role.toLowerCase()}-1`, role })}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ThingsController],
      providers: [
        { provide: TOKEN_SERVICE, useValue: tokens },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('lets any authenticated user reach routes without @Roles', async () => {
    await request(app.getHttpServer())
      .get('/things')
      .set('Authorization', await bearer('USER'))
      .expect(200);
  });

  it('forbids a regular user from an admin-only route', async () => {
    await request(app.getHttpServer())
      .delete('/things')
      .set('Authorization', await bearer('USER'))
      .expect(403);
  });

  it('allows an admin through an admin-only route', async () => {
    await request(app.getHttpServer())
      .delete('/things')
      .set('Authorization', await bearer('ADMIN'))
      .expect(200, { purged: true });
  });
});
