import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: { default: "DOLOKALO — Le monde de vos expériences", template: "%s — DOLOKALO" }, description: "Découvrez, réservez et vivez des expériences partout dans le monde.", applicationName: "DOLOKALO" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fr"><body>{children}</body></html>; }
