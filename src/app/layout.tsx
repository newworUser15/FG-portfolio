import type { Metadata, Viewport } from "next";
import "./globals.css";
import { UiProvider } from "@/components/ui/UiProvider";
import Header from "@/components/Header";
import GlobalOverlays from "@/components/ui/GlobalOverlays";
import InstallPrompt from "@/components/ui/InstallPrompt";
import CookieConsent from "@/components/ui/CookieConsent";
import { getSession } from "@/lib/auth/server";
import { getSiteContent } from "@/lib/data/site-content";

export const metadata: Metadata = {
  title: "Florian Gitton — Autour d'un cliché",
  description: "Photographie de portraits, mariages et documentaire. Galeries privées et réservation en ligne.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Florian Gitton",
  },
  icons: {
    // Onglet du navigateur : appareil photo du logo (src/app/icon.svg, net sur
    // les écrans haute définition) + src/app/favicon.ico pour les anciens navigateurs.
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-180.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F0E0C",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [user, content] = await Promise.all([getSession(), getSiteContent()]);

  return (
    <html lang="fr" className="h-full">
      <body className="min-h-full">
        <UiProvider>
          <div style={{ height: "100dvh", display: "flex", flexDirection: "column" }}>
            <Header user={user} />
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
              {children}
            </div>
          </div>
          <GlobalOverlays user={user} content={content} />
          <InstallPrompt />
          <CookieConsent />
        </UiProvider>
      </body>
    </html>
  );
}
