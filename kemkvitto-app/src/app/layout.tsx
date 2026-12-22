import type { Metadata } from "next";
import "./globals.css";
import SessionWrapper from "@/components/SessionWrapper";
import { I18nProvider } from "@/lib/i18n";
import { figtree, jetbrains, jost } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.kemkvitto.se"),
  title: "Kemkvitto",
  description: "Digitala kvitton för kemtvätt",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Kemkvitto",
    description: "Digitala kvitton för kemtvätt",
    url: "https://www.kemkvitto.se",
    siteName: "Kemkvitto",
    locale: "sv_SE",
    type: "website",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 1200, alt: "Kemkvitto" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kemkvitto",
    description: "Digitala kvitton för kemtvätt",
    images: ["/opengraph-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="sv" className={`${figtree.variable} ${jost.variable} ${jetbrains.variable}`}>
      <body>
        <I18nProvider>
          <SessionWrapper>{children}</SessionWrapper>
        </I18nProvider>
      </body>
    </html>
  );
}
