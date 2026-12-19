
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  getProductDetails,
  getProductImages,
  type CatalogProduct,
} from "@/lib/catalog";

export default function HomeNewProducts() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadNewProducts() {
      if (!supabase) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(4);

      if (error) {
        console.error("Error cargando novedades:", error);
        setLoading(false);
        return;
      }

      setProducts((data || []) as CatalogProduct[]);
      setLoading(false);
    }

    loadNewProducts();
  }, []);

  function money(value: number) {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(value);
  }

  return (
    <section className="offi-home-new">
      <div className="offi-home-new-heading">
        <div>
          <p className="offi-home-eyebrow">RECIÉN LLEGADOS</p>
          <h2>LO NUEVO EN OFFI<span>.</span></h2>
          <p>Las últimas piezas que llegaron para tu estilo.</p>
        </div>

        <Link href="/catalogo/todos">
          VER TODO ↗
        </Link>
      </div>

      {loading ? (
        <p className="offi-home-new-message">Cargando novedades...</p>
      ) : products.length === 0 ? (
        <p className="offi-home-new-message">
          Pronto tendremos nuevas piezas para ti.
        </p>
      ) : (
        <div className="offi-home-new-grid">
          {products.map((product) => {
            const images = getProductImages(product);
            const details = getProductDetails(product.category);

            return (
              <Link
                href={`/producto/${product.id}`}
                key={product.id}
                className="offi-home-new-card"
              >
                <div className="offi-home-new-image">
                  {images[0] ? (
                    <img src={images[0]} alt={product.name} />
                  ) : (
                    <div className="offi-home-new-no-image">
                      OFFI STORE
                    </div>
                  )}

                  <span className="offi-home-new-tag">
                    NUEVO
                  </span>

                  {product.status === "Agotado" && (
                    <span className="offi-home-new-sold">
                      AGOTADO
                    </span>
                  )}

                  {product.status === "Bajo encargo" && (
                    <span className="offi-home-new-order">
                      BAJO ENCARGO
                    </span>
                  )}
                </div>

                <div className="offi-home-new-info">
                  <p>{details.brand || details.type}</p>
                  <h3>{product.name}</h3>
                  <strong>{money(Number(product.price))}</strong>
                  <span>VER PRODUCTO ↗</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
