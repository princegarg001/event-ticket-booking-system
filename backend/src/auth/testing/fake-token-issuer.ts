import { type AccessTokenClaims, type TokenService } from '../application/token.service';

/** A transparent, unsigned "token" so tests can assert exactly which claims were issued. */
export class FakeTokenIssuer implements TokenService {
  static decode(token: string): AccessTokenClaims {
    return JSON.parse(token.replace(/^fake\./, '')) as AccessTokenClaims;
  }

  issue(claims: AccessTokenClaims): Promise<string> {
    return Promise.resolve(`fake.${JSON.stringify({ sub: claims.sub, role: claims.role })}`);
  }

  verify(token: string): Promise<AccessTokenClaims | null> {
    try {
      return Promise.resolve(FakeTokenIssuer.decode(token));
    } catch {
      return Promise.resolve(null);
    }
  }
}
