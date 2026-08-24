import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Urna IBRC",
  description: "Sistema de votação da IBRC.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body suppressHydrationWarning className="antialiased">
        {children}
      </body>
    </html>
  );
}
