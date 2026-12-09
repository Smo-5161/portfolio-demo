// Root layout: fonts, metadata defaults, consent defaults, A/B test script, tracking (production only), header, footer (with the contact details) and consent banner.
import TrackingEvents from "@/components/TrackingEvents";
import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import Script from "next/script";
import Analytics, { consentDefaults } from "@/components/Analytics";
import ConsentBanner from "@/components/ConsentBanner";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { abScript } from "@/lib/ab-test";
import { JsonLd, websiteJsonLd } from "@/lib/jsonld";
import { GTM_ID } from "@/lib/tracking";
import { SITE_URL, contact, routeInfo, routes } from "@/lib/site";
import "./globals.css";

const home = routeInfo("/");

// Self-hosted at build time by next/font: no request to Google from the visitor's browser.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

// Site-wide defaults. Each page overrides title, description and canonical via lib/seo.ts.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: home.title, template: `%s | ${contact.name}` },
  description: home.description,
  applicationName: `${contact.name} — Portfolio`,
  authors: [{ name: contact.name, url: contact.linkedin }],
  creator: contact.name,
  openGraph: {
    type: "website",
    siteName: `${contact.name} — Portfolio`,
    locale: "en_US",
    title: home.title,
    description: home.description,
  },
  twitter: { card: "summary_large_image", title: home.title, description: home.description },
  // The whole site as one Markdown document, for AI assistants (app/llms-full.txt).
  alternates: { types: { "text/markdown": "/llms-full.txt" } },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

// Tracking only on the production deployment: preview URLs and local dev stay out of GA4 and Clarity.
const TRACKING = process.env.VERCEL_ENV === "production";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`scroll-smooth ${inter.variable} ${serif.variable}`} suppressHydrationWarning>
      <Script id="consent-defaults" strategy="beforeInteractive">
        {consentDefaults}
      </Script>
      {TRACKING && <Analytics />}
      <body className="font-sans">
        {/* A/B test: draws or reads the variant and sets <html data-cta-variant> before the first paint.
            suppressHydrationWarning on <html> because that attribute is not in the server HTML. */}
        <script dangerouslySetInnerHTML={{ __html: abScript }} />
        {TRACKING && (
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        )}
        <JsonLd data={websiteJsonLd} />
        <SiteHeader />
        <div id="content">{children}</div>
        <SiteFooter />
        <TrackingEvents portfolioPaths={routes.filter((r) => r.portfolio).map((r) => r.path)} />
        <ConsentBanner />
      </body>
    </html>
  );
}
