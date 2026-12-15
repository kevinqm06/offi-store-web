import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offi Store | Frescos X100pre",
  description: "Ropa y accesorios originales. Envíos a toda Colombia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
