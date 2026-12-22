import type { Metadata } from "next";
import {
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { loadClubs, loadMatches, loadStandings } from "@/lib/load-data";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "QSL Analytics Hub 2026-2027",
  description:
    "Static tactical & statistical hub for the Qatar Stars League (Doha Bank Stars League) 2026-2027. Trilingual AR/EN/FR.",
};

// Runs before first paint so persisted RTL/LTR choice never flashes wrong direction.
const localeBootstrapScript = `
(function() {
  try {
    var params = new URLSearchParams(window.location.search);
    var urlLang = params.get('lang');
    var stored = window.localStorage.getItem('qsl-analytics-locale');
    var lang = (urlLang === 'ar' || urlLang === 'en' || urlLang === 'fr')
      ? urlLang
      : ((stored === 'ar' || stored === 'en' || stored === 'fr') ? stored : 'en');
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clubsData = loadClubs();
  const standingsData = loadStandings();
  const matchesData = loadMatches();
  const navClubs = clubsData.clubs.map((c) => ({
    club_id: c.club_id,
    name: c.name,
  }));
  const firstMatchId = matchesData.matches[0]?.match_id ?? null;

  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${ibmPlexArabic.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: localeBootstrapScript }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <LanguageProvider>
          <SiteHeader clubs={navClubs} firstMatchId={firstMatchId} />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            {children}
          </main>
          <SiteFooter generatedAt={standingsData.generated_at} />
        </LanguageProvider>
      </body>
    </html>
  );
}
