import { PrismaClient } from "@prisma/client";
import { ingestPayload } from "../src/lib/ingest";

const prisma = new PrismaClient();

// Pushes a batch of random lab events through the live ingestion pipeline so you
// can watch the dashboard update. Usage: pnpm simulate [count]
async function main() {
  const count = Number(process.argv[2] ?? 3);
  const integration = await prisma.integration.findFirst();
  if (!integration) throw new Error("No integration found. Register an org and connect software first.");

  const users = ["dana@northwind.lab", "sam@northwind.lab", "guest@northwind.lab"];
  const scenarios = [
    { event: "entry.signed", data: { signed: true, signatureMeaning: "approved", witnessed: true } },
    { event: "entry.signed", data: { signed: true } }, // missing signature meaning
    { event: "entry.edited", data: { changeReason: "typo fix" } },
    { event: "entry.edited", data: {} }, // missing change reason
    { event: "record.deleted", data: {} }, // GMP-style violation if subscribed
    { event: "sample.disposed", data: { disposalMethod: "incineration", hazardClass: "biohazard" } },
    { event: "sample.disposed", data: {} }, // missing method/hazard class
  ];

  const events = Array.from({ length: count }).map(() => {
    const s = scenarios[Math.floor(Math.random() * scenarios.length)];
    return {
      user: users[Math.floor(Math.random() * users.length)],
      event: s.event,
      timestamp: new Date().toISOString(),
      data: { notebookId: `NB-${Math.floor(Math.random() * 100)}`, ...s.data },
    };
  });

  const summary = await ingestPayload(integration.id, { events });
  console.log(
    `Pushed ${summary.ingested} actions -> ${summary.results} checks, ` +
      `${summary.violations} violations, ${summary.warnings} warnings`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
