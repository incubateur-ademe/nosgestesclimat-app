import type { SimulationStatus } from '@nosgestesclimat/core/features/simulations/validators/simulation.schema'
import { toError } from '@nosgestesclimat/core/lib/to-error'
import { prisma } from '@nosgestesclimat/core/prisma/client'
import { Prisma } from '@nosgestesclimat/core/prisma/generated/client'
import { parseArgs } from 'node:util'

// A simulation is complete once the major questions result has been reached,
// minor questions being optional.
const COMPLETED_STATUSES = [
  'major_questions_result_seen',
  'answering_minor_questions',
  'full_result_seen',
] as const satisfies readonly SimulationStatus[]

export async function findPollParticipantEmails(
  slug: string
): Promise<string[]> {
  const poll = await prisma.poll.findUnique({
    where: { slug },
    select: { id: true },
  })

  if (!poll) {
    throw new Error(`No campaign with slug "${slug}"`)
  }

  // VerifiedUser.id is the User id: joining on it drops unverified and erased
  // accounts.
  const rows = await prisma.$queryRaw<{ email: string }[]>`
    SELECT DISTINCT "verified"."email"
    FROM "ngc"."SimulationPoll" AS "participation"
    JOIN "ngc"."Simulation" AS "simulation"
      ON "simulation"."id" = "participation"."simulationId"
    JOIN "ngc"."VerifiedUser" AS "verified"
      ON "verified"."id" = "simulation"."userId"
    WHERE "participation"."pollId" = ${poll.id}
      AND "simulation"."status"::text IN (${Prisma.join([...COMPLETED_STATUSES])})
    ORDER BY "verified"."email"
  `

  return rows.map(({ email }) => email)
}

const USAGE = `Usage: node --experimental-strip-types --env-file=.env scripts/db/export-poll-emails.ts --slug <slug> > emails.csv

Prints a CSV with an email header and one row per verified user who completed a
simulation attached to the campaign.`

const csvField = (value: string): string =>
  /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value

const toCsv = (emails: string[]): string =>
  ['email', ...emails.map(csvField)].join('\n') + '\n'

const isMain =
  process.argv[1] && import.meta.url === `file://${process.argv[1]}`

if (isMain) {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      slug: { type: 'string', short: 's' },
      help: { type: 'boolean', short: 'h' },
    },
  })

  if (values.help) {
    console.log(USAGE)
    process.exit(0)
  }

  const slug = values.slug

  if (!slug) {
    console.error(`Missing --slug\n\n${USAGE}`)
    process.exit(1)
  }

  findPollParticipantEmails(slug)
    .then((emails) => {
      process.stdout.write(toCsv(emails))
      process.exit(0)
    })
    .catch((error) => {
      console.error(toError(error).message)
      process.exit(1)
    })
}
