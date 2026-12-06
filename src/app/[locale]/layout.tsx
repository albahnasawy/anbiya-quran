import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALES, getDirection, getMessages, isValidLocale } from "@/lib/i18n";
import { AppProvider } from "@/components/providers/AppProvider";
import { PwaRegister } from "@/components/providers/PwaRegister";
import { Navbar } from "@/components/layout/Navbar";
import { CommandSearch } from "@/components/layout/CommandSearch";
import { Footer } from "@/components/layout/Footer";
import { LocaleAttributesSync } from "@/components/layout/LocaleAttributesSync";
import { AudioPlayerBar } from "@/components/quran-services/AudioPlayerBar";
import { TafsirDrawer } from "@/components/quran-services/TafsirDrawer";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { ScrollToTop } from "@/components/ui/ScrollToTop";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const messages = getMessages(locale);
  return {
    title: {
      default: messages.brand.name,
      template: `%s | ${messages.brand.name}`,
    },
    description: messages.brand.tagline,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dir = getDirection(locale);
  const messages = getMessages(locale);

  return (
    <AppProvider>
      <LocaleAttributesSync locale={locale} dir={dir} />
      <PwaRegister />
      <div dir={dir} lang={locale} className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--accent-ink)] focus:shadow-lg"
        >
          {messages.ui.skipToContent}
        </a>
        <Navbar locale={locale} messages={messages} />
        <OfflineBanner messages={messages} />
        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6"
        >
          {children}
        </main>
        <Footer locale={locale} messages={messages} />
        <CommandSearch locale={locale} messages={messages} />
        <AudioPlayerBar locale={locale} messages={messages} />
        <TafsirDrawer locale={locale} messages={messages} />
        <ScrollToTop messages={messages} />
      </div>
    </AppProvider>
  );
}
