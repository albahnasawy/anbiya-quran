import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import {
  IBM_Plex_Sans_Arabic,
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Plus_Jakarta_Sans,
  Reem_Kufi,
} from "next/font/google";
import "./globals.css";

const dgKufi = localFont({
  src: "../fonts/DG-Kufi.ttf",
  variable: "--font-calligraphy",
  display: "swap",
});

const uthmanicHafs = localFont({
  src: "../fonts/UthmanicHafs1Ver18.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-quran",
  display: "swap",
});

const notoNaskh = Noto_Naskh_Arabic({
  weight: ["400", "700"],
  subsets: ["arabic"],
  variable: "--font-naskh",
  display: "swap",
  preload: false,
});

const reemKufi = Reem_Kufi({
  weight: ["600", "700"],
  subsets: ["arabic"],
  variable: "--font-kufi",
  display: "swap",
  preload: false,
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  weight: ["400", "600", "700"],
  subsets: ["arabic"],
  variable: "--font-arabic",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
  preload: false,
});

const notoUrdu = Noto_Nastaliq_Urdu({
  weight: ["400", "700"],
  subsets: ["arabic"],
  variable: "--font-urdu",
  display: "swap",
  preload: false,
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "الأنبياء في القرآن",
    template: "%s | الأنبياء في القرآن",
  },
  description:
    "موسوعة تفاعلية موثّقة لقصص الأنبياء والرسل الـ 25 (1,820 آية) بالترتيب الزمني، والعلاقات والأنساب، والتشريعات الإلهية بالرسم العثماني مع التفسير والتلاوة.",
  openGraph: {
    type: "website",
    siteName: "الأنبياء في القرآن",
    locale: "ar_EG",
    title: "الأنبياء في القرآن",
    description:
      "موسوعة تفاعلية موثّقة لقصص الأنبياء والرسل الـ 25 (1,820 آية) بالترتيب الزمني، والعلاقات والأنساب، والتشريعات الإلهية بالرسم العثماني.",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "الأنبياء في القرآن" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "الأنبياء في القرآن",
    description:
      "موسوعة تفاعلية موثّقة لقصص الأنبياء والرسل الـ 25 بالترتيب الزمني، والعلاقات والأنساب، والتشريعات الإلهية بالرسم العثماني.",
    images: ["/icons/icon-512.png"],
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0F5132",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fontClasses = [
    uthmanicHafs.variable,
    dgKufi.variable,
    notoNaskh.variable,
    reemKufi.variable,
    ibmPlexArabic.variable,
    plusJakarta.variable,
    notoUrdu.variable,
  ].join(" ");

  return (
    <html lang="ar" dir="rtl" data-theme="paper" className={fontClasses} suppressHydrationWarning>
      <body className="antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
        {children}
      </body>
    </html>
  );
}
