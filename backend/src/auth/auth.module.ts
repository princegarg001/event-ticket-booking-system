import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService, type JwtModuleOptions } from '@nestjs/jwt';
import { type Env } from '../config/env.schema';
import { GetProfile } from './application/get-profile.use-case';
import { LoginUser } from './application/login-user.use-case';
import { PASSWORD_HASHER, type PasswordHasher } from './application/password-hasher';
import { RegisterUser } from './application/register-user.use-case';
import { TOKEN_SERVICE, type TokenService } from './application/token.service';
import { USER_REPOSITORY, type UserRepository } from './application/user.repository';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { AuthController } from './interface/auth.controller';
import { JwtAuthGuard } from './interface/jwt-auth.guard';
import { RolesGuard } from './interface/roles.guard';

/**
 * Composition root for authentication. Use cases are plain classes (no Nest decorators),
 * so they are wired here with factories and stay trivially unit-testable.
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): JwtModuleOptions => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: {
          expiresIn: config.get('JWT_EXPIRES_IN', { infer: true }),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    {
      provide: PASSWORD_HASHER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new BcryptPasswordHasher(config.get('BCRYPT_SALT_ROUNDS', { infer: true })),
    },
    {
      provide: TOKEN_SERVICE,
      inject: [JwtService],
      useFactory: (jwt: JwtService) => new JwtTokenService(jwt),
    },
    {
      provide: RegisterUser,
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
      useFactory: (users: UserRepository, hasher: PasswordHasher) =>
        new RegisterUser(users, hasher),
    },
    {
      provide: LoginUser,
      inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE],
      useFactory: (users: UserRepository, hasher: PasswordHasher, tokens: TokenService) =>
        new LoginUser(users, hasher, tokens),
    },
    {
      provide: GetProfile,
      inject: [USER_REPOSITORY],
      useFactory: (users: UserRepository) => new GetProfile(users),
    },
    // Order matters: authenticate first, then authorise.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [USER_REPOSITORY],
})
export class AuthModule {}
