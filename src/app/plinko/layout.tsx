import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/plinko/plinko.css";

export const metadata: Metadata = {
  title: "Plinko",
  description: "Drop balls through a board of pegs and land them in the big slots. Points only.",
};

export default function PlinkoLayout({ children }: { children: ReactNode }) {
  return <div data-plinko-root="">{children}</div>;
}
