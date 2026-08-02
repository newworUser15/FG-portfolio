import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
for (const f of ["app.db", "app.db-wal", "app.db-shm"]) {
  const p = path.join(dataDir, f);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}
console.log("Database reset. Run `npm run db:migrate` and `npm run db:seed` again.");
