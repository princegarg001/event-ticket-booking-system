/**
 * Idempotent demo data: an admin, a regular user and a spread of upcoming events.
 *   npm run seed
 * Re-running is safe: users are upserted by email and events by code. Seat counts of
 * existing events are left alone so real bookings are never contradicted.
 */
import { PrismaClient, type Role } from '@prisma/client';
import { hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';

const prisma = new PrismaClient();
const DAY = 86_400_000;

const users: Array<{ email: string; name: string; password: string; role: Role }> = [
  {
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com',
    name: 'Ada Admin',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!',
    role: 'ADMIN',
  },
  { email: 'user@example.com', name: 'Uma User', password: 'User1234!', role: 'USER' },
];

const IST_OFFSET_MS = 330 * 60_000; // the demo venues are in India (UTC+05:30)

/** `days` from today at `hour` local venue time. */
const at = (days: number, hour: number) => {
  const d = new Date(Date.now() + days * DAY);
  d.setUTCHours(hour, 0, 0, 0);
  return new Date(d.getTime() - IST_OFFSET_MS);
};

const events = [
  {
    code: 'JAZZ-NIGHT',
    name: 'Jazz Night at the Blue Note',
    venue: 'Blue Note, Mumbai',
    category: 'music',
    startsAt: at(5, 19),
    priceCents: 2500,
    totalSeats: 120,
    description: 'An intimate evening with a live quartet playing standards and originals.',
  },
  {
    code: 'ROCK-FEST',
    name: 'Monsoon Rock Festival',
    venue: 'Jawaharlal Nehru Stadium, Delhi',
    category: 'music',
    startsAt: at(21, 15),
    priceCents: 8900,
    totalSeats: 5000,
    description: 'Twelve bands, two stages, one long night of rock.',
  },
  {
    code: 'STANDUP-01',
    name: 'Stand-up Saturday',
    venue: 'The Comedy Store, Bengaluru',
    category: 'comedy',
    startsAt: at(9, 20),
    priceCents: 1500,
    totalSeats: 80,
    description: 'Five comics, fresh material, no filter.',
  },
  {
    code: 'TECH-SUMMIT',
    name: 'Cloud Native Summit',
    venue: 'HICC, Hyderabad',
    category: 'conference',
    startsAt: at(35, 9),
    priceCents: 15000,
    totalSeats: 600,
    description: 'Two days of talks on Kubernetes, observability and platform engineering.',
  },
  {
    code: 'FOOD-WALK',
    name: 'Old Delhi Food Walk',
    venue: 'Chandni Chowk, Delhi',
    category: 'food',
    startsAt: at(3, 17),
    priceCents: 1200,
    totalSeats: 20,
    description: 'A guided walk through eight legendary street-food stalls.',
  },
  {
    code: 'CHESS-OPEN',
    name: 'City Open Chess Tournament',
    venue: 'Town Hall, Pune',
    category: 'sports',
    startsAt: at(14, 10),
    priceCents: 500,
    totalSeats: 64,
    description: 'Rapid format, seven rounds, all ratings welcome.',
  },
  {
    code: 'OPERA-GALA',
    name: 'Opera Gala: Verdi & Puccini',
    venue: 'NCPA, Mumbai',
    category: 'theatre',
    startsAt: at(28, 19),
    priceCents: 6500,
    totalSeats: 2,
    description: 'Arias and duets with full orchestra. Almost sold out.',
  },
  {
    code: 'FILM-FEST',
    name: 'Indie Film Festival',
    venue: 'PVR Director’s Cut, Delhi',
    category: 'film',
    startsAt: at(45, 11),
    priceCents: 3000,
    totalSeats: 300,
    description: 'Shorts and features from first-time filmmakers, with Q&As.',
  },
];

async function main(): Promise<void> {
  for (const u of users) {
    const passwordHash = await hash(u.password, 12);
    await prisma.user.upsert({
      where: { email: u.email },
      update: { role: u.role },
      create: { id: randomUUID(), email: u.email, name: u.name, passwordHash, role: u.role },
    });
  }
  for (const e of events) {
    await prisma.event.upsert({
      where: { code: e.code },
      update: {},
      create: { id: randomUUID(), ...e, availableSeats: e.totalSeats },
    });
  }
  console.log(`Seeded ${users.length} users and ${events.length} events.`);
  console.log(`Admin login: ${users[0].email} / ${users[0].password}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
