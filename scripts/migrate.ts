import "dotenv/config";
import { ensureSchema, closePool } from "../src/lib/db";

async function main() {
  await ensureSchema();
  console.log("Database schema is up to date.");
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
