import { type Role } from '../domain/user';

export const TOKEN_SERVICE = Symbol('TokenService');

/** The claims we sign. Kept minimal: identity and role, nothing personal. */
export interface AccessTokenClaims {
  sub: string;
  role: Role;
}

export interface TokenService {
  issue(claims: AccessTokenClaims): Promise<string>;
  /** Resolves the claims, or null when the token is malformed, tampered with or expired. */
  verify(token: string): Promise<AccessTokenClaims | null>;
}
