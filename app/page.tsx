
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  image_urls?: string[] | string | null;
  sizes: string[] | string | null;
  colors: string[] | string[] | null;
  status: "Disponible" | "Bajo encargo" | "Agotado";
  description: string | null;
};

const demo: Product[] = [
  { id:"demo-1", name:"Camiseta Jordan", category:"Camisetas", price:170000, image_url:null, sizes:["S","M","L","XL"], colors:["Negro"], status:"Bajo encargo", description:"Consulta tallas y disponibilidad." },
  { id:"demo-2", name:"Pantaloneta Nike Club Alumni", category:"Pantalonetas", price:175000, image_url:null, sizes:["S","M","L","XL"], colors:["Negro"], status:"Bajo encargo", description:"Consulta tallas y disponibilidad." },
  { id:"demo-3", name:"Gorra Nike Dri-FIT", category:"Gorras", price:160000, image_url:null, sizes:["Única"], colors:["Negro"], status:"Disponible", description:"Unidades limitadas." },
  { id:"demo-4", name:"Conjunto Nike Tech", category:"Sudaderas", price:0, image_url:null, sizes:["S","M","L","XL"], colors:["Negro"], status:"Bajo encargo", description:"Precio por confirmar." }
];

const money = (n: number) =>
  n > 0
    ? n.toLocaleString("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
      })
    : "Consultar precio";

function getProductImage(p: Product): string | null {
  let images = p.image_urls;

  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [];
    }
  }

  if (Array.isArray(images) && images.length > 0) {
    return images[0];
  }

  return p.image_url || null;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>(demo);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProducts(data as Product[]);
      } else if (error) {
        console.error("Error cargando productos:", error);
      }

      setLoading(false);
    }

    load();
  }, []);

  const categories = [
    "Todos",
    ...Array.from(new Set(products.map(p => p.category)))
  ];

  const shown = useMemo(
    () =>
      products.filter(
        p =>
          (category === "Todos" || p.category === category) &&
          p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [products, category, search]
  );

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">ROPA Y ACCESORIOS</p>
          <h1>
            FRESCOS<br /><em>X100PRE.</em>
          </h1>
          <p>Tu estilo, tu flow. Prendas originales y referencias seleccionadas.</p>
          <a className="primary" href="#catalogo">
            EXPLORAR CATÁLOGO <span>↓</span>
          </a>
        </div>

        <div className="hero-mark">
          <img
            src="/logo-offi.png"
            alt="Logo oficial Offi Store"
            className="hero-offi-logo"
          />
        </div>
      </section>

      <section className="ticker">
        <span>ORIGINAL • ENTREGA EN CALI • ENVÍOS A TODA COLOMBIA • BAJO ENCARGO • </span>
      </section>

      <section id="catalogo" className="catalog">
        <div className="section-head">
          <div>
            <p className="eyebrow">SELECCIÓN OFFI</p>
            <h2>Catálogo<span>.</span></h2>
          </div>
          <p className="muted">Encuentra tu próxima prenda.</p>
        </div>

        <input
          className="search"
          placeholder="Buscar productos..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="filters">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={category === c ? "active" : ""}
            >
              {c}
            </button>
          ))}
        </div>

        {loading && <p className="muted">Cargando catálogo...</p>}

        <div className="products">
          {shown.map(p => {
            const image = getProductImage(p);
            const agotado = p.status === "Agotado";

            return (
              <article className="product" key={p.id}>
                <Link href={`/producto/${p.id}`} className="product-card-link">
                  <div className="product-image" style={{ position: "relative", overflow: "hidden" }}>
                    {image ? (
                      <img
                        src={image}
                        alt={p.name}
                        style={{
                          filter: agotado ? "brightness(0.48)" : "none",
                          transition: "filter 0.25s ease"
                        }}
                      />
                    ) : (
                      <div
                        className="placeholder"
                        style={{
                          filter: agotado ? "brightness(0.48)" : "none"
                        }}
                      >
                        <span>OFFI</span>
                        <small>{p.category.toUpperCase()}</small>
                      </div>
                    )}

                    <label
                      style={agotado ? {
                        position: "absolute",
                        top: "14px",
                        left: "0",
                        zIndex: 2,
                        background: "#d71920",
                        color: "#fff",
                        padding: "9px 15px",
                        fontSize: "12px",
                        fontWeight: 900,
                        letterSpacing: "1px",
                        borderRadius: "0 4px 4px 0"
                      } : undefined}
                      className={
                        agotado
                          ? ""
                          : p.status === "Disponible"
                            ? "available"
                            : "order-only"
                      }
                    >
                      {agotado ? "AGOTADO" : p.status}
                    </label>
                  </div>

                  <div className="product-info">
                    <p className="category">{p.category}</p>
                    <h3>{p.name}</h3>
                    <strong>{money(p.price)}</strong>
                  </div>
                </Link>

                <div className="product-info product-action">
                  <Link href={`/producto/${p.id}`} className="add">
                    {agotado ? "VER PRODUCTO" : "VER PRODUCTO"} <span>↗</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {!loading && !shown.length && (
          <p className="muted">No encontramos productos con esa búsqueda.</p>
        )}
      </section>

      <footer>
        <a className="brand" href="#">
          <img
            src="/logo-offi.png"
            alt="Offi Store"
            className="site-logo"
          />
        </a>
        <p>FRESCOS X100PRE. · Envíos a toda Colombia</p>
        <small>© {new Date().getFullYear()} Offi Store</small>
      </footer>

      <a className="admin-link" href="/admin">
        ADMINISTRACIÓN ↗
      </a>
    </main>
  );
}
