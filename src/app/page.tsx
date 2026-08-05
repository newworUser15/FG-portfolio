import { listPublicAlbums, photosForAlbum } from "@/lib/data/albums";
import { decoratePhotos, stockReel, type PhotoVM } from "@/lib/photo-view";
import PortfolioHome, { type GenreData } from "@/components/portfolio/PortfolioHome";

// Cette page lit la base de données. Sans ceci, Next.js tente de la
// pré-générer en HTML statique PENDANT le build (avant que la base ne soit
// forcément joignable depuis l'environnement de build Amplify), ce qui
// provoque des timeouts de 60s répétés et fait échouer le build.
export const dynamic = "force-dynamic";

const STOCK_SEED: Record<string, number> = { Portraits: 64, Landscapes: 683, Weddings: 106, Street: 483 };
const GENRE_LABEL: Record<string, string> = { Portraits: "Portraits", Landscapes: "Mode", Weddings: "Mariage", Street: "Documentaire" };
const CATEGORIES = ["Portraits", "Landscapes", "Weddings", "Street"] as const;

export default async function Home() {
  const albums = await listPublicAlbums();

  const genres: GenreData[] = await Promise.all(
    CATEGORIES.map(async (cat) => {
      const albumsInCat = albums.filter((a) => a.category === cat);
      const photosByAlbum = await Promise.all(albumsInCat.map((a) => photosForAlbum(a.id)));
      const photos: PhotoVM[] = photosByAlbum.flatMap((rows) => decoratePhotos(rows));
      const uploaded = photos.filter((p) => p.hasSrc);
      const reelSource = uploaded.length ? uploaded : stockReel(STOCK_SEED[cat] ?? 100);
      const reel = Array.from({ length: 6 }, (_, i) => ({
        ...reelSource[i % reelSource.length],
        id: `${reelSource[i % reelSource.length].id}-reel-${i}`,
        delay: `${-i * 4}s`,
      }));
      return { category: cat, label: GENRE_LABEL[cat], reel, modalPhotos: photos };
    })
  );

  return <PortfolioHome genres={genres} />;
}
