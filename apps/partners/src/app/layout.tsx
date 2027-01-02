import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "DOLOKALO PARTNERS | DOLOKALO", description: "La nouvelle plateforme DOLOKALO." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fr"><body>{children}</body></html>; }
