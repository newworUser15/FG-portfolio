// Charge les variables d'environnement pour les scripts (migrate, seed,
// reset) : d'abord .env.local (comme Next.js), puis .env en secours.
import { config } from "dotenv";

config({ path: ".env.local" });
config();
