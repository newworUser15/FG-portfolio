import { ensureSchema, db, uid } from "../src/lib/db";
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
const AR: [number, number][] = [[4,5],[3,4],[1,1],[4,3],[5,4],[2,3],[3,2],[4,5]];

function dayOffset(n: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

async function main() {
  ensureSchema();

  console.log("Seeding accounts...");
  let admin = findUserByEmail("admin@studio.com");
  if (!admin) {
    admin = await createUser({
      email: "admin@studio.com",
      password: "admin",
      name: "Florian Gitton",
      role: "admin",
    });
  }
  let client = findUserByEmail("client@demo.com");
  if (!client) {
    client = await createUser({
      email: "client@demo.com",
      password: "demo",
      name: "Sofia Marin",
      role: "client",
    });
  }

  const existingAlbums = db.prepare("SELECT COUNT(*) as c FROM albums").get() as { c: number };
  if (existingAlbums.c > 0) {
    console.log("Albums already seeded, skipping catalogue seed.");
  } else {
    console.log("Seeding albums & photos...");
    let pid = 0;
    const mk = (album: ReturnType<typeof createAlbum>, n: number, captions: string[]) => {
      for (let i = 0; i < n; i++) {
        const [w, h] = AR[(pid + i) % AR.length];
        const tone = TONES[(pid * 5) % TONES.length];
        addPhoto(album.id, { width: w, height: h, tone, caption: captions[i % captions.length] });
        pid++;
      }
    };

    const a1 = createAlbum({ title: "Lumière du Nord", dateLabel: "Mars 2026", category: "Landscapes", visibility: "public" });
    mk(a1, 6, ["Fjord, 05h42","Ligne de crête","Marée basse","Champ de neige","Au-dessus de la ligne des arbres","Première lumière"]);

    const a2 = createAlbum({ title: "Vœux", dateLabel: "Févr. 2026", category: "Weddings", visibility: "public" });
    mk(a2, 5, ["Le premier regard","Enlacés","Confettis","Un moment de calme","Dernière danse"]);

    const a3 = createAlbum({ title: "Visages", dateLabel: "Janv. 2026", category: "Portraits", visibility: "public" });
    mk(a3, 6, ["Studio I","Lumière de fenêtre","De profil","Mains","Naturel","Contre-jour"]);

    const a4 = createAlbum({ title: "Après la tombée du jour", dateLabel: "Déc. 2025", category: "Street", visibility: "public" });
    mk(a4, 5, ["Passage piéton","Néon","Dernier train","Pluie","Pas de porte"]);

    const a5 = createAlbum({ title: "Sofia & Daniel — Sélection", dateLabel: "Mai 2026", category: "Weddings", visibility: "private", clientEmail: "client@demo.com" });
    mk(a5, 12, ["Préparatifs","Les vœux","Portraits","Famille","Réception","Détails","Heure dorée","Discours","Première danse","Cierges magiques","Sur le vif","La sortie"]);

    const a6 = createAlbum({ title: "Fiançailles — Littoral", dateLabel: "Avr. 2026", category: "Portraits", visibility: "private", clientEmail: "client@demo.com" });
    mk(a6, 8, ["Dunes","Rires","La balade","Gros plan","Embruns","Sur la jetée","Coucher de soleil","Nous"]);
  }

  const existingAppts = db.prepare("SELECT COUNT(*) as c FROM appointments").get() as { c: number };
  if (existingAppts.c === 0) {
    console.log("Seeding appointments...");
    createAppointment({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", service: "Séance fiançailles",
      date: dayOffset(3), slot: "10:00", note: "Lieu en bord de mer, heure dorée de préférence.",
    });
    createAppointment({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", service: "Revue d’album",
      date: dayOffset(9), slot: "14:30", note: "",
    });
  }

  const existingThreads = db.prepare("SELECT COUNT(*) as c FROM message_threads").get() as { c: number };
  if (existingThreads.c === 0) {
    console.log("Seeding messages...");
    const thread = ensureThread("client@demo.com", "Sofia Marin");
    const now = Date.now();
    const seedMsg = (from: "client" | "admin", text: string, hoursAgo: number) => {
      db.prepare("INSERT INTO messages (id, thread_id, from_role, text, ts) VALUES (?, ?, ?, ?, ?)")
        .run(uid("m"), thread.id, from, text, now - hoursAgo * 60 * 60 * 1000);
    };
    seedMsg("client", "Bonjour Florian ! On a adoré les aperçus des fiançailles — quand pourra-t-on voir la série complète ?", 26);
    seedMsg("admin", "Ravi que ça vous plaise ! La galerie complète sera prête vendredi. Je la partage dès qu’elle est en ligne.", 25);
    seedMsg("client", "Génial, merci beaucoup 🙏", 24);
  }

  const existingQuotes = db.prepare("SELECT COUNT(*) as c FROM quotes").get() as { c: number };
  if (existingQuotes.c === 0) {
    console.log("Seeding quotes...");
    createQuote({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", title: "Mariage — Journée complète",
      items: [
        { desc: "Reportage journée complète (10 h)", qty: 1, price: 2400 },
        { desc: "Second photographe", qty: 1, price: 650 },
        { desc: "Album d’art, 30 pages", qty: 1, price: 480 },
      ],
    });
    createQuote({
      clientEmail: "client@demo.com", clientName: "Sofia Marin", title: "Séance fiançailles",
      items: [
        { desc: "Séance fiançailles (2 h)", qty: 1, price: 420 },
        { desc: "Images retouchées supplémentaires", qty: 10, price: 18 },
      ],
    });
    // mark the wedding quote accepted, like the prototype's seed
    const wedding = db.prepare("SELECT id FROM quotes WHERE title = 'Mariage — Journée complète'").get() as { id: string };
    if (wedding) db.prepare("UPDATE quotes SET status = 'accepted' WHERE id = ?").run(wedding.id);
  }

  console.log("Seed complete.");
  console.log("  Admin  → admin@studio.com / admin");
  console.log("  Client → client@demo.com / demo");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
