import type { Metadata } from "next";
import { Saira } from "next/font/google";
import type { ReactNode } from "react";
import "@/sea-battlefield/sea.css";

// The width axis gives the wide lettering used for the logo.
const saira = Saira({ subsets: ["latin"], axes: ["wdth"], variable: "--font-saira" });

export const metadata: Metadata = {
  title: "Sea Battlefield",
  description: "Place your fleet and take turns firing with the AI. A naval arcade game.",
};

export default function SeaBattlefieldLayout({ children }: { children: ReactNode }) {
  return (
    <div data-sea-root="" className={saira.variable}>
      {children}
    </div>
  );
}
