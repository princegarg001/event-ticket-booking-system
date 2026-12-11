import { Injectable } from '@nestjs/common';
import { Prisma, type User as UserRow } from '@prisma/client';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { type UserRepository } from '../application/user.repository';
import { EmailAlreadyRegisteredError } from '../domain/auth.errors';
import { Email } from '../domain/email';
import { User } from '../domain/user';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    return row ? toDomain(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async create(user: User): Promise<void> {
    try {
      await this.prisma.user.create({
        data: {
          id: user.id,
          email: user.email.value,
          name: user.name,
          passwordHash: user.passwordHash,
          role: user.role,
        },
      });
    } catch (error) {
      // Two concurrent sign-ups can both pass the use case's pre-check; the unique index decides.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new EmailAlreadyRegisteredError();
      }
      throw error;
    }
  }
}

function toDomain(row: UserRow): User {
  return User.restore({
    id: row.id,
    email: Email.of(row.email),
    name: row.name,
    passwordHash: row.passwordHash,
    role: row.role,
  });
}
