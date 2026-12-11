import { BadRequestException, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { type Request } from 'express';

const KEY_PATTERN = /^[A-Za-z0-9_\-:.]{1,100}$/;

/** Reads the optional `Idempotency-Key` header (IETF draft), rejecting malformed keys. */
export const IdempotencyKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const raw = ctx.switchToHttp().getRequest<Request>().header('idempotency-key');
    if (raw === undefined) return undefined;
    if (!KEY_PATTERN.test(raw)) {
      throw new BadRequestException(
        'Idempotency-Key must be 1-100 characters of letters, digits, "_", "-", ":" or "."',
      );
    }
    return raw;
  },
);
