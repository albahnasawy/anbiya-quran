import React from "react";
import type { Metadata } from "next";
import { AdminPublishClient } from "@/components/admin/AdminPublishClient";

export const metadata: Metadata = {
  title: "لوحة النشر التلقائي واليدوي — الأنبياء في القرآن",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPublishPage() {
  return (
    <main
      dir="rtl"
      lang="ar"
      className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <AdminPublishClient />
    </main>
  );
}
