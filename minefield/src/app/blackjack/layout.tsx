import type { Metadata } from "next";
import { Bodoni_Moda } from "next/font/google";
import type { ReactNode } from "react";
import "@/blackjack/blackjack.css";

const bodoni = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-bodoni" });

export const metadata: Metadata = {
  title: "Blackjack",
  description: "Casino blackjack against the dealer, played with virtual credits.",
};

export default function BlackjackLayout({ children }: { children: ReactNode }) {
  return (
    <div data-bj-root="" className={bodoni.variable}>
      {children}
    </div>
  );
}
