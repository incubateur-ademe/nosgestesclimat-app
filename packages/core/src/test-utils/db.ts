import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'
import * as path from 'node:path'
import { PrismaPGlite } from 'pglite-prisma-adapter'
import { PrismaClient } from '../prisma/generated/client.ts'

type TestPrismaClient = ReturnType<typeof createPrismaClient>

interface TestDb {
  prisma: TestPrismaClient
  migrate(
    migrationsDir: string,
    include?: (migrationName: string) => boolean
  ): Promise<void>
  exec(sql: string): Promise<void>
  teardown(): Promise<void>
}

export async function createTestDatabase(): Promise<TestDb> {
  const pgClient = new PGlite()
  await pgClient.waitReady
  const prisma = createPrismaClient(new PrismaPGlite(pgClient))

  async function migrate(
    migrationsDir: string,
    include: (migrationName: string) => boolean = () => true
  ) {
    const migrationPaths = (await readdir(migrationsDir))
      .filter((migrationPath) => migrationPath !== 'migration_lock.toml')
      .filter(include)
      .map((migrationPath) =>
        path.join(migrationsDir, migrationPath, 'migration.sql')
      )
      .reduce(async (promise, filename) => {
        // start reading…
        // PGlite holds a single connection and cannot build or drop an index
        // concurrently. The test databases are empty, so the plain form is
        // equivalent.
        const migration = (await readFile(filename, 'utf8'))
          .replaceAll('CREATE INDEX CONCURRENTLY', 'CREATE INDEX')
          .replaceAll('DROP INDEX CONCURRENTLY', 'DROP INDEX')
        // …while previous migration resolves
        await promise
        await pgClient.exec(migration)
      }, Promise.resolve())

    await migrationPaths
  }

  async function exec(sql: string) {
    await pgClient.exec(sql)
  }

  async function teardown() {
    await prisma.$disconnect()
    await pgClient.close()
  }

  return { prisma, migrate, exec, teardown }
}

function createPrismaClient(adapter: PrismaPGlite) {
  return new PrismaClient({ adapter })
}
