import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HoloTicket · Mira tu puesto antes de comprar",
  description: "Ticketería deportiva con vista 3D y realidad aumentada desde tu asiento.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${inter.className} min-h-screen bg-[#0B1020] text-white antialiased`}>{children}<Footer /></body>
    </html>
  );
}
