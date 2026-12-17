
import "./globals.css";
import type { Metadata } from "next";
import { CartProvider } from "@/lib/cart-context";
import SiteHeader from "@/components/site-header";

export const metadata: Metadata = {
  title: "Offi Store | Frescos X100pre",
  description: "Ropa y accesorios originales. Envíos a toda Colombia.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <CartProvider>
          <SiteHeader />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
