import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from './jwt-token.service';

describe('JwtTokenService', () => {
  const secret = 'unit-test-secret-of-decent-length';
  const service = new JwtTokenService(new JwtService({ secret, signOptions: { expiresIn: '1h' } }));

  it('round-trips the claims it signs', async () => {
    const token = await service.issue({ sub: 'user-1', role: 'ADMIN' });
    await expect(service.verify(token)).resolves.toEqual({ sub: 'user-1', role: 'ADMIN' });
  });

  it('rejects a token signed with a different secret', async () => {
    const forged = await new JwtService({ secret: 'some-other-secret-value' }).signAsync({
      sub: 'user-1',
      role: 'ADMIN',
    });
    await expect(service.verify(forged)).resolves.toBeNull();
  });

  it('rejects an expired token', async () => {
    const expired = await new JwtService({ secret }).signAsync(
      { sub: 'user-1', role: 'USER' },
      { expiresIn: -10 },
    );
    await expect(service.verify(expired)).resolves.toBeNull();
  });

  it('rejects garbage and tokens with unexpected claims', async () => {
    await expect(service.verify('not-a-jwt')).resolves.toBeNull();
    const odd = await new JwtService({ secret }).signAsync({ sub: 'user-1', role: 'ROOT' });
    await expect(service.verify(odd)).resolves.toBeNull();
  });
});
