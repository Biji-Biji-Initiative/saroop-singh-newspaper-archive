import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, League_Gothic, Libre_Caslon_Text } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { OfflineRegister } from "@/components/offline-register";
import { InPageJumps } from "@/components/in-page-jumps";
import { SITE_ORIGIN } from "@/lib/site";

// League Gothic revives a 1903 newspaper headline face; Caslon was the ordinary book and news text of the time.
const gothic = League_Gothic({ variable: "--font-gothic", subsets: ["latin"] });
const caslon = Libre_Caslon_Text({ variable: "--font-caslon", subsets: ["latin"], weight: "400" });
// The large serif of the family premiere in July 2026.
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"] });

const description =
  "Saroop Singh set the Selangor half-mile record in Kuala Lumpur in July 1937. His story, told from the newspaper clippings that name him.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    template: "%s | Saroop Singh",
    default: "Saroop Singh, runner. Kuala Lumpur, 1937",
  },
  description,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Saroop Singh Archive",
    title: "Saroop Singh, runner. Kuala Lumpur, 1937",
    description,
    images: [{ url: "/share/saroop-singh.jpg", width: 1200, height: 630, alt: "Saroop Singh in his running vest, from the Straits Times of 19 July 1937" }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d1310",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${gothic.variable} ${caslon.variable} ${cormorant.variable}`}>
      <body>
        <a href="#main-content" className="skip-link">Skip to the page</a>
        <InPageJumps />
        <OfflineRegister />
        <div className="flex min-h-dvh flex-col">
          <Header />
          <div id="main-content" className="flex-1" tabIndex={-1}>
            {children}
          </div>
          <Footer />
        </div>
      </body>
    </html>
  );
}
