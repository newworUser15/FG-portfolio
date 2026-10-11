import "./env";
import { ensureSchema, query, exec, closePool, uid } from "../src/lib/db";
import { createUser, findUserByEmail } from "../src/lib/data/users";
import { createAlbum, addPhoto } from "../src/lib/data/albums";
import { createAppointment } from "../src/lib/data/appointments";
import { ensureThread } from "../src/lib/data/messages";
import { createQuote } from "../src/lib/data/quotes";

const TONES = [
  "#3A362F","#2E3230","#332B26","#28312F","#3B2E26","#2A2E2C",
  "#362E29","#2C302D","#332F2A","#26282A","#352E27","#2A2D28",
  "#302B24","#282B2A","#332C25","#252826",
];
const DEMO_CLIENT_EMAIL = "client@demo.com";
const DEMO_CLIENT_PASSWORD = "demo-client-2026";

const AR: [number, number][] = [[4,5],[3,4],[1,1],[4,3],[5,4],[2,3],[3,2],[4,5]];

function dayOffset(n: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

async function count(table: string): Promise<number> {
  const rows = await query<{ c: number }>(`SELECT COUNT(*)::int as c FROM ${table}`);
  return rows[0].c;
}

async function main() {
  await ensureSchema();

  // --- Compte admin : identifiants lus dans les variables d'environnement,
  // jamais de mot de passe par défaut.
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (!adminEmail || adminPassword.length < 10) {
    throw new Error(
      "Définissez ADMIN_EMAIL et ADMIN_PASSWORD (10 caractères minimum) dans .env.local avant de lancer le seed."
    );
  }
  console.log("Création du compte admin...");
  if (!(await findUserByEmail(adminEmail))) {
    await createUser({ email: adminEmail, password: adminPassword, name: "Florian Gitton", role: "admin" });
  } else {
    console.log("  Le compte admin existe déjà, inchangé.");
  }

  // --- Données de démonstration : uniquement avec `npm run db:seed -- --demo`.
  if (!process.argv.includes("--demo")) {
    console.log("Seed terminé (sans données de démo). Ajoutez --demo pour créer des albums/clients d'exemple.");
    await closePool();
    return;
  }

  console.log("Création du client de démo...");
  if (!(await findUserByEmail(DEMO_CLIENT_EMAIL))) {
    await createUser({ email: DEMO_CLIENT_EMAIL, password: DEMO_CLIENT_PASSWORD, name: "Sofia Marin", role: "client" });
  }

  if ((await count("albums")) > 0) {
    console.log("Albums already seeded, skipping catalogue seed.");
  } else {
    console.log("Seeding albums & photos...");
    let pid = 0;
    const mk = async (album: { id: string }, n: number, captions: string[]) => {
      for (let i = 0; i < n; i++) {
        const [w, h] = AR[(pid + i) % AR.length];
        const tone = TONES[(pid * 5) % TONES.length];
        await addPhoto(album.id, { width: w, height: h, tone, caption: captions[i % captions.length] });
        pid++;
      }
    };

    const a1 = await createAlbum({ title: "Lumière du Nord", dateLabel: "Mars 2026", category: "Landscapes", visibility: "public" });
    await mk(a1, 6, ["Fjord, 05h42","Ligne de crête","Marée basse","Champ de neige","Au-dessus de la ligne des arbres","Première lumière"]);

    const a2 = await createAlbum({ title: "Vœux", dateLabel: "Févr. 2026", category: "Weddings", visibility: "public" });
    await mk(a2, 5, ["Le premier regard","Enlacés","Confettis","Un moment de calme","Dernière danse"]);

    const a3 = await createAlbum({ title: "Visages", dateLabel: "Janv. 2026", category: "Portraits", visibility: "public" });
    await mk(a3, 6, ["Studio I","Lumière de fenêtre","De profil","Mains","Naturel","Contre-jour"]);

    const a4 = await createAlbum({ title: "Après la tombée du jour", dateLabel: "Déc. 2025", category: "Street", visibility: "public" });
    await mk(a4, 5, ["Passage piéton","Néon","Dernier train","Pluie","Pas de porte"]);

    const a5 = await createAlbum({ title: "Sofia & Daniel — Sélection", dateLabel: "Mai 2026", category: "Weddings", visibility: "private", clientEmail: "client@demo.com" });
    await mk(a5, 12, ["Préparatifs","Les vœux","Portraits","Famille","Réception","Détails","Heure dorée","Discours","Première danse","Cierges magiques","Sur le vif","La sortie"]);

    const a6 = await createAlbum({ title: "Fiançailles — Littoral", dateLabel: "Avr. 2026", category: "Portraits", visibility: "private", clientEmail: "client@demo.com" });
    await mk(a6, 8, ["Dunes","Rires","La balade","Gros plan","Embruns","Sur la jetée","Coucher de soleil","Nous"]);
  }

  if ((await count("appointments")) === 0) {
    console.log("Seeding appointments...");
    await createAppointment({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", service: "Séance fiançailles",
      date: dayOffset(3), slot: "10:00", note: "Lieu en bord de mer, heure dorée de préférence.",
    });
    await createAppointment({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", service: "Revue d’album",
      date: dayOffset(9), slot: "14:30", note: "",
    });
  }

  if ((await count("message_threads")) === 0) {
    console.log("Seeding messages...");
    const thread = await ensureThread("client@demo.com", "Sofia Marin");
    const now = Date.now();
    const seedMsg = async (from: "client" | "admin", text: string, hoursAgo: number) => {
      await exec(
        "INSERT INTO messages (id, thread_id, from_role, text, ts) VALUES ($1, $2, $3, $4, $5)",
        [uid("m"), thread.id, from, text, now - hoursAgo * 60 * 60 * 1000]
      );
    };
    await seedMsg("client", "Bonjour Florian ! On a adoré les aperçus des fiançailles — quand pourra-t-on voir la série complète ?", 26);
    await seedMsg("admin", "Ravi que ça vous plaise ! La galerie complète sera prête vendredi. Je la partage dès qu’elle est en ligne.", 25);
    await seedMsg("client", "Génial, merci beaucoup 🙏", 24);
  }

  if ((await count("quotes")) === 0) {
    console.log("Seeding quotes...");
    await createQuote({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", title: "Mariage — Journée complète",
      items: [
        { desc: "Reportage journée complète (10 h)", qty: 1, price: 2400 },
        { desc: "Second photographe", qty: 1, price: 650 },
        { desc: "Album d’art, 30 pages", qty: 1, price: 480 },
      ],
    });
    await createQuote({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", title: "Séance fiançailles",
      items: [
        { desc: "Séance fiançailles (2 h)", qty: 1, price: 420 },
        { desc: "Images retouchées supplémentaires", qty: 10, price: 18 },
      ],
    });
    await exec("UPDATE quotes SET status = 'accepted' WHERE title = 'Mariage — Journée complète'");
  }

  console.log("Seed terminé.");
  console.log(`  Admin  → ${adminEmail} / (ADMIN_PASSWORD)`);
  console.log(`  Client de démo → ${DEMO_CLIENT_EMAIL} / ${DEMO_CLIENT_PASSWORD}`);
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
