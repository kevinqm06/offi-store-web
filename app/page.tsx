 
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  sizes: string[] | string | null;
  colors: string[];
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

export default function Home() {
  const [products, setProducts] = useState<Product[]>(demo);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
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
        .neq("status", "Agotado")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProducts(data as Product[]);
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
          p.name.toLowerCase().includes(search.toLowerCase()) &&
          p.status !== "Agotado"
      ),
    [products, category, search]
  );

  const count = Object.values(cart).reduce((a, b) => a + b, 0);

  function add(id: string) {
    setCart(c => ({ ...c, [id]: (c[id] || 0) + 1 }));
  }

  function remove(id: string) {
    setCart(c => {
      const n = { ...c };

      if ((n[id] || 0) <= 1) {
        delete n[id];
      } else {
        n[id]--;
      }

      return n;
    });
  }

  function order() {
    const lines = Object.entries(cart).map(([id, qty]) => {
      const p = products.find(x => x.id === id)!;
      return `• ${p.name} x${qty} — ${money(p.price)}`;
    });

    const total = Object.entries(cart).reduce(
      (sum, [id, qty]) =>
        sum + (products.find(p => p.id === id)?.price || 0) * qty,
      0
    );

    const msg = `Hola Offi Store 🔥 Quiero hacer este pedido:\n${lines.join("\n")}\n\nTotal estimado: ${money(total)}\n\n¿Me confirman disponibilidad, tallas y envío?`;

    const phone = (
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573106068619"
    ).replace(/\D/g, "");

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#">
          OFFI<span>STORE</span>
        </a>
        <a className="cartlink" href="#catalogo">
          CATÁLOGO · {count} <span>🛍</span>
        </a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">ROPA Y ACCESORIOS</p>
          <h1>
            FRESCOS<br /><em>X100PRE.</em>
          </h1>
          <p>Tu estilo, tu flow. Prendas originales y referencias seleccionadas.</p>
          <a className="primary" href="#catalogo">
            EXPLORAR CATÁLOGO <span>↘</span>
          </a>
        </div>
        <div className="hero-mark">
          <span>O</span><b>F</b><span>FI</span>
          <small>STORE / COLOMBIA</small>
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
          {shown.map(p => (
            <article className="product" key={p.id}>
              <div className="product-image">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} />
                ) : (
                  <div className="placeholder">
                    <span>OFFI</span>
                    <small>{p.category.toUpperCase()}</small>
                  </div>
                )}

                <label className={p.status === "Disponible" ? "available" : "order-only"}>
                  {p.status}
                </label>
              </div>

              <div className="product-info">
                <p className="category">{p.category}</p>
                <h3>{p.name}</h3>
                <strong>{money(p.price)}</strong>

                <p className="details">
                  {Array.isArray(p.sizes) && p.sizes.length
                    ? `Tallas: ${p.sizes.join(" / ")}`
                    : typeof p.sizes === "string" && p.sizes.trim()
                      ? `Tallas: ${p.sizes}`
                      : "Consulta tallas"}
                </p>

                <button className="add" onClick={() => add(p.id)}>
                  AGREGAR AL PEDIDO <span>＋</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {!shown.length && (
          <p className="muted">No encontramos productos con esa búsqueda.</p>
        )}
      </section>

      <section className="orderbar">
        <div>
          <b>Tu pedido</b>
          <span>{count} producto(s) seleccionado(s)</span>
        </div>
        <button disabled={!count} onClick={order}>
          PEDIR POR WHATSAPP ↗
        </button>
      </section>

      <footer>
        <a className="brand" href="#">
          OFFI<span>STORE</span>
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

