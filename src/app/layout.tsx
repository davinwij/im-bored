import type { Metadata, Viewport } from "next";
import { Figtree, Oxanium } from "next/font/google";
import type { ReactNode } from "react";
import { RegisterSW } from "@/components/RegisterSW";
import { BJ_SETTINGS_KEY, SEA_SETTINGS_KEY, SETTINGS_KEY } from "@/lib/storageKeys";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const oxanium = Oxanium({ subsets: ["latin"], variable: "--font-oxanium" });

export const metadata: Metadata = {
  title: { default: "I'm Bored", template: "%s | I'm Bored" },
  description: "Little games for when you have nothing to do.",
  applicationName: "I'm Bored",
  appleWebApp: { capable: true, title: "I'm Bored", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1129",
};

// Runs before first paint so returning players don't see a flash of the default theme.
// Each game has its own.
const restoreTheme = `try{var t=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")).state.theme;if(t)document.documentElement.dataset.theme=t}catch(e){}`;
const restoreSeaTheme = `if(location.pathname.startsWith("/sea-battlefield")){var s;try{s=JSON.parse(localStorage.getItem("${SEA_SETTINGS_KEY}")).state.theme}catch(e){}document.documentElement.dataset.sea=s||"deep-ocean"}`;
const restoreArcana = `if(location.pathname.startsWith("/arcana-deck"))document.documentElement.dataset.arcana=""`;
const restoreBjTheme = `if(location.pathname.startsWith("/blackjack")){var b;try{b=JSON.parse(localStorage.getItem("${BJ_SETTINGS_KEY}")).state.theme}catch(e){}document.documentElement.dataset.bj=b||"classic"}`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="midnight"
      className={`${figtree.variable} ${oxanium.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme + restoreSeaTheme + restoreBjTheme + restoreArcana }} />
      </head>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
