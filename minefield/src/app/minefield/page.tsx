import type { Metadata } from "next";
import { MinefieldApp } from "@/components/MinefieldApp";

export const metadata: Metadata = {
  title: "Minefield",
  description: "A modern arcade Minesweeper with five difficulties and six themes.",
};

export default function Page() {
  return <MinefieldApp />;
}
