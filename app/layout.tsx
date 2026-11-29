import type { Metadata, Viewport } from "next";

import { Mountains_of_Christmas, Nunito } from "next/font/google";
import "./globals.css";

const display = Mountains_of_Christmas({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-display",
  adjustFontFallback: false,
});

const body = Nunito({
  weight: ["500", "700", "800"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Le réveillon des affamés",
  description: "On organise le repas de Noël en famille. Chut, c’est secret.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
      nosnippet: true,
      noimageindex: true,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#6d1522",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
