import { validateSync } from 'class-validator';
import { MaxUtf8Bytes } from './max-utf8-bytes';

class Secret {
  @MaxUtf8Bytes(72)
  value!: unknown;
}

const errorsFor = (value: unknown) => {
  const secret = new Secret();
  secret.value = value;
  return validateSync(secret);
};

describe('MaxUtf8Bytes', () => {
  it('accepts a string of exactly the limit', () => {
    expect(errorsFor('a'.repeat(72))).toHaveLength(0);
  });

  it('measures bytes, not characters', () => {
    expect(errorsFor('é'.repeat(36))).toHaveLength(0); // 36 characters, 72 bytes
    expect(errorsFor('é'.repeat(37))).toHaveLength(1); // 37 characters, 74 bytes
    expect(errorsFor('🎟'.repeat(19))).toHaveLength(1); // 19 characters, 76 bytes
  });

  it('explains the limit in bytes', () => {
    const [error] = errorsFor('a'.repeat(73));
    expect(error.constraints).toEqual({ maxUtf8Bytes: 'value must be at most 72 bytes long' });
  });

  it('rejects non-strings', () => {
    expect(errorsFor(42)).toHaveLength(1);
  });
});
