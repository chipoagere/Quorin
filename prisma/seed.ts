// Quorin starts empty — there is no demo/mock data. New users register an
// organization (Free plan) and build it up: connect software, add protocols
// (AI-found or custom), and start monitoring.
//
// This script intentionally seeds nothing. It exists so `pnpm db:seed` and
// `pnpm db:reset` remain valid commands.

async function main() {
  console.log("Quorin seeds no mock data — the app starts fresh.");
  console.log("Register an organization at /register to begin.");
}

main();
