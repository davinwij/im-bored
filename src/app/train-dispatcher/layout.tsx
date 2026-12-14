import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/train-dispatcher/dispatcher.css";

export const metadata: Metadata = {
  title: "Train Dispatcher",
  description: "Draw railway lines between stations and keep a growing city moving. Points only.",
};

export default function TrainDispatcherLayout({ children }: { children: ReactNode }) {
  return <div data-dispatcher-root="">{children}</div>;
}
