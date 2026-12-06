import React from "react";
import type { Metadata } from "next";
import { PwaRegister } from "@/components/providers/PwaRegister";
import { WelcomeSplash } from "@/components/welcome/WelcomeSplash";

export const metadata: Metadata = {
  title: {
    absolute: "الأنبياء في القرآن | Prophets in the Noble Quran",
  },
  description:
    "موسوعة تفاعلية هادئة لقصص الأنبياء والرسل الـ 25 بالرسم العثماني — اختر لغتك للدخول. An interactive encyclopedia of the 25 prophets in The Noble Quran.",
};

export default function RootPage() {
  return (
    <>
      <PwaRegister />
      <WelcomeSplash />
    </>
  );
}
