import type { Metadata, Viewport } from "next";
import { Geist, Source_Serif_4 } from "next/font/google";
import { CookieConsent } from "@/components/cookie-consent";
import { site } from "@/content";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--f-sans", display: "swap" });
/** The headings' voice: a light serif with an optical-size axis, so hairlines hold up on black at every size. */
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--f-serif", display: "swap", axes: ["opsz"], style: ["normal"] });

const description =
  "I'm Kwame, a growth partner for business owners. I plan your marketing and carry it out myself: I film it and build it with AI. Book a free 30-minute call, or learn it yourself with my free Starter Kit.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Kwame, growth partner for business owners · 18K Intelligence", template: "%s · 18K Intelligence" },
  description,
  openGraph: { title: "I plan your marketing and carry it out myself", description, siteName: "18K Intelligence", type: "website" },
  twitter: { card: "summary_large_image", title: "I plan your marketing and carry it out myself", description },
};

export const viewport: Viewport = { themeColor: "#0C0B0A", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
