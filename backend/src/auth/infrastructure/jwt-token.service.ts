import { type JwtService } from '@nestjs/jwt';
import { type AccessTokenClaims, type TokenService } from '../application/token.service';

export class JwtTokenService implements TokenService {
  constructor(private readonly jwt: JwtService) {}

  issue(claims: AccessTokenClaims): Promise<string> {
    return this.jwt.signAsync({ sub: claims.sub, role: claims.role });
  }

  async verify(token: string): Promise<AccessTokenClaims | null> {
    try {
      const payload = await this.jwt.verifyAsync<Partial<AccessTokenClaims>>(token);
      if (
        typeof payload.sub !== 'string' ||
        (payload.role !== 'USER' && payload.role !== 'ADMIN')
      ) {
        return null;
      }
      return { sub: payload.sub, role: payload.role };
    } catch {
      return null;
    }
  }
}
