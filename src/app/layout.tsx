import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { CookieConsent } from "@/components/cookie-consent";
import { site } from "@/content";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--f-sans", display: "swap" });

const description =
  "Learn the skills to grow a business from Kwame, a growth operator: building websites, apps and automations with AI, filmmaking, content, marketing and sales. Join the waitlist, get the free Starter Kit or book a free 30-minute call.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "18K Intelligence · Kwame, growth operator", template: "%s · 18K Intelligence" },
  description,
  openGraph: { title: "18K Intelligence · Learn the skills to grow a business", description, siteName: "18K Intelligence", type: "website" },
  twitter: { card: "summary_large_image", title: "18K Intelligence · Learn the skills to grow a business", description },
};

export const viewport: Viewport = { themeColor: "#0E0D0F", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
