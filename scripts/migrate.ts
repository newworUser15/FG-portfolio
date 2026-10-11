import "./env";
import { ensureSchema, closePool } from "../src/lib/db";
import { ensureBucket, bucketName } from "../src/lib/storage/supabase";

async function main() {
  await ensureSchema();
  console.log("Schéma de la base à jour.");
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const r = await ensureBucket();
    console.log(r === "created" ? `Bucket de photos "${bucketName()}" créé.` : `Bucket de photos "${bucketName()}" déjà présent.`);
  } else {
    console.log("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY absents : bucket de photos non vérifié.");
  }
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
