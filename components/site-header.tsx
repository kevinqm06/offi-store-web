
"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-context";

export default function SiteHeader() {
  const { items } = useCart();

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <header className="offi-header">
      <Link href="/" className="offi-header-logo">
        <img src="/logo-offi.png" alt="Offi Store" />
      </Link>

      <Link href="/" className="offi-header-title">
        LA OFFI STORE
      </Link>

      <nav className="offi-header-actions">
        <Link href="/#catalogo" className="offi-header-catalog">
          CATÁLOGO
        </Link>

        <Link href="/carrito" className="offi-header-cart">
          CARRITO 🛒 ({cartCount})
        </Link>
      </nav>
    </header>
  );
}
