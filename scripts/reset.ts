import "./env";
import { exec, closePool } from "../src/lib/db";

async function main() {
  await exec(`
    DROP TABLE IF EXISTS site_content, login_attempts, favorites, quote_items, quotes, messages, message_threads,
      appointments, photos, albums, users CASCADE;
  `);
  console.log("Database reset. Run \`npm run db:migrate\` and \`npm run db:seed\` again.");
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
