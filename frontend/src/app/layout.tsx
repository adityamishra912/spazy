import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "spaZy — Find your people", description: "A little corner of the internet to share what makes you, you." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
