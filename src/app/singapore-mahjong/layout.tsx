import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/singapore-mahjong/mahjong.css";

export const metadata: Metadata = {
  title: "Singapore Mahjong",
  description: "Four-player Singapore Mahjong against three AI opponents. Points only.",
};

export default function MahjongLayout({ children }: { children: ReactNode }) {
  return <div data-mahjong-root="">{children}</div>;
}
