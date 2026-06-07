import { PrismaClient } from "@prisma/client";
import { pollAllDue } from "../src/lib/integrations/poll";

// Polls every due integration once, then exits. For local testing without a
// scheduler: `pnpm poll`. Run it on a loop or wire /api/cron/poll to real cron.
const prisma = new PrismaClient();

pollAllDue()
  .then((result) => {
    console.log(`Polled ${result.polled} integration(s), ${result.errors} error(s)`);
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
