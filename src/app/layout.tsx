import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Tamil, Noto_Sans_Telugu } from "next/font/google";
import "./globals.css";
import { SWRegister } from "@/components/SWRegister";

const dmsans = DM_Sans({ subsets: ["latin"], variable: "--font-dmsans", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"], variable: "--font-serif-display", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600", "700"], variable: "--font-deva", display: "swap" });
const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], weight: ["400", "600", "700"], variable: "--font-tamil", display: "swap" });
const beng = Noto_Sans_Bengali({ subsets: ["bengali"], weight: ["400", "600", "700"], variable: "--font-beng", display: "swap" });
const telu = Noto_Sans_Telugu({ subsets: ["telugu"], weight: ["400", "600", "700"], variable: "--font-telu", display: "swap" });

export const metadata: Metadata = {
  title: "Swar: your voice, understood",
  description: "Swar understands people whose speech is hard to understand, and speaks for them clearly.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "Swar", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf7f0", viewportFit: "cover" };

const sizeScript = `try{var s=parseFloat(localStorage.getItem('swar-text')||'1.2');document.documentElement.style.fontSize=(18*s)+'px'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${dmsans.variable} ${serif.variable} ${deva.variable} ${tamil.variable} ${beng.variable} ${telu.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: sizeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <main className="mx-auto min-h-dvh max-w-md px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">{children}</main>
        <SWRegister />
      </body>
    </html>
  );
}
