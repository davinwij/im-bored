import type { Metadata } from "next";
import { Cinzel } from "next/font/google";
import type { ReactNode } from "react";
import "@/arcana-deck/arcana.css";

const cinzel = Cinzel({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-cinzel" });

export const metadata: Metadata = {
  title: "Arcana Deck",
  description: "A roguelike deck builder: chain elemental card combinations and outscore twelve encounters.",
};

export default function ArcanaLayout({ children }: { children: ReactNode }) {
  return (
    <div data-arcana-root="" className={cinzel.variable}>
      {children}
    </div>
  );
}
