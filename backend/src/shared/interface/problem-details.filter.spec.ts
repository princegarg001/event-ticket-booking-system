import {
  Body,
  Controller,
  Get,
  type INestApplication,
  NotFoundException,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsInt, Min } from 'class-validator';
import request from 'supertest';
import { DomainError } from '../domain/domain-error';
import { configureHttp } from './configure-http';

class SoldOutError extends DomainError {
  readonly kind = 'rule_violation';
  readonly code = 'EVENT_SOLD_OUT';
}

class TakenError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'CODE_TAKEN';
}

class QuantityDto {
  @IsInt()
  @Min(1)
  quantity!: number;
}

@Controller('probe')
class ProbeController {
  @Get('rule')
  rule() {
    throw new SoldOutError('Only 2 seats left');
  }

  @Get('conflict')
  conflict() {
    throw new TakenError('Code ABC is taken');
  }

  @Get('http')
  http() {
    throw new NotFoundException('No such thing');
  }

  @Get('crash')
  crash() {
    throw new Error('connection to 10.0.0.5 refused: password=hunter2');
  }

  @Post('validate')
  validate(@Body() body: QuantityDto) {
    return body;
  }
}

describe('ProblemDetailsFilter', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [ProbeController] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureHttp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('maps a business-rule violation to 422 problem+json with its stable code', async () => {
    const res = await request(app.getHttpServer()).get('/probe/rule').expect(422);

    expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(res.body).toMatchObject({
      status: 422,
      title: 'Unprocessable Entity',
      code: 'EVENT_SOLD_OUT',
      detail: 'Only 2 seats left',
      instance: '/probe/rule',
    });
  });

  it('maps a conflict to 409', async () => {
    const res = await request(app.getHttpServer()).get('/probe/conflict').expect(409);
    expect(res.body.code).toBe('CODE_TAKEN');
  });

  it('keeps framework HTTP exceptions in the same shape', async () => {
    const res = await request(app.getHttpServer()).get('/probe/http').expect(404);
    expect(res.body).toMatchObject({ code: 'NOT_FOUND', detail: 'No such thing' });
  });

  it('reports invalid and unknown fields per field', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe/validate')
      .send({ quantity: 0, isAdmin: true })
      .expect(400);

    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'quantity' }),
        expect.objectContaining({ field: 'isAdmin' }),
      ]),
    );
  });

  it('hides internal details of unexpected errors', async () => {
    const res = await request(app.getHttpServer()).get('/probe/crash').expect(500);

    expect(res.body).toMatchObject({ code: 'INTERNAL_ERROR' });
    expect(JSON.stringify(res.body)).not.toMatch(/hunter2|10\.0\.0\.5/);
  });
});
