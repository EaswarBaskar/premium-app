import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import SmoothScroll from "@/components/SmoothScroll";
import ClickFeedback from "@/components/ClickFeedback";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#171615",
};

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://traxva.in";
const adsenseClientId = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "").trim();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Inviterax · Your love story, beautifully invited.",
    template: "%s · Inviterax",
  },
  description:
    "Design and share beautiful digital wedding invitations with RSVP tracking, guest list management and personal touches. By Eantrax.",
  keywords: [
    "digital wedding invitation",
    "online invitations India",
    "wedding RSVP tracker",
    "luxury digital stationery",
    "shagun UPI invitation",
    "Indian wedding e-invites",
  ],
  authors: [{ name: "Eantrax", url: "https://eantrax.com" }],
  creator: "Eantrax",
  publisher: "Inviterax",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: appUrl,
    siteName: "Inviterax",
    title: "Inviterax · Your love story, beautifully invited.",
    description:
      "Craft bespoke digital invitations in minutes. Real-time RSVP tracking, WhatsApp sharing, digital Shagun, and interactive storyboards.",
    images: [
      {
        url: "/images/inviterax-logo.svg",
        width: 1200,
        height: 630,
        alt: "Inviterax digital wedding invitations",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Inviterax · Your love story, beautifully invited.",
    description: "Create and share bespoke digital event and wedding invitations with real-time RSVPs.",
    images: ["/images/inviterax-logo.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Inviterax",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${appUrl}/#organization`,
      name: "Inviterax",
      url: appUrl,
      logo: `${appUrl}/images/inviterax-logo.svg`,
      parentOrganization: {
        "@type": "Organization",
        name: "Eantrax",
        url: "https://eantrax.com",
      },
    },
    {
      "@type": "WebApplication",
      "@id": `${appUrl}/#webapp`,
      name: "Inviterax Digital Wedding Invitations",
      applicationCategory: "DesignApplication",
      operatingSystem: "All",
      url: appUrl,
      description: "Create and share bespoke luxury digital invitations with real-time RSVP tracking.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${playfair.variable}`}>
      <head>
        {adsenseClientId && (
          <meta name="google-adsense-account" content={adsenseClientId} />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <ClickFeedback />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
