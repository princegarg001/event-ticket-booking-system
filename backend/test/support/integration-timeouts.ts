/**
 * Integration hooks boot the whole Nest app and open a PostgreSQL pool. On a cold machine
 * (every CI run: fresh node_modules, first Prisma engine load, empty database) the first
 * file's beforeAll can take well over Jest's 5 s default, which fails every test in it.
 */
jest.setTimeout(30_000);
