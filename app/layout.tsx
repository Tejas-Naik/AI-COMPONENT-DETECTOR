import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  title: "AI Component Detector",
  description:
    "Point your phone camera at an electronic component — resistor, capacitor, LED, transistor, diode — and get instant AI identification.",
  applicationName: "AI Component Detector",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geist.className} h-full`}>
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <nav className="flex items-center gap-6 px-4 py-3 border-b border-zinc-800 text-sm">
          <Link href="/" className="font-semibold text-base text-white">
            ComponentAI
          </Link>
          <Link href="/scan" className="text-zinc-400 hover:text-white transition-colors">
            Scan
          </Link>
          <Link href="/history" className="text-zinc-400 hover:text-white transition-colors">
            History
          </Link>
          <Link href="/library" className="text-zinc-400 hover:text-white transition-colors">
            Library
          </Link>
        </nav>
        <main className="flex-1 flex flex-col">{children}</main>
        <footer className="px-4 py-3 border-t border-zinc-800 text-xs text-zinc-500 text-center">
          The camera identifies component <em>type</em> by appearance only — it cannot measure values or test if a part works. Accuracy depends on lighting and background.
        </footer>
      </body>
    </html>
  );
}
