
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getArray,
  getProductDetails,
  type CatalogProduct,
  PRODUCT_STATUSES,
  PRODUCT_TYPES,
} from "@/lib/catalog";
import { supabase } from "@/lib/supabase";

export default function FiltersPage() {
  const router = useRouter();

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const [brands, setBrands] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("recent");

  useEffect(() => {
    async function loadProducts() {
      if (!supabase) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select("*");

      if (error) {
        console.error("Error cargando filtros:", error);
      } else {
        setProducts((data || []) as CatalogProduct[]);
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  const allBrands = Array.from(
    new Set(
      products
        .map((product) => getProductDetails(product.category).brand)
        .filter(Boolean)
    )
  ).sort();

  const allTypes = Array.from(
    new Set(
      products
        .map((product) => getProductDetails(product.category).type)
        .filter(Boolean)
    )
  ).sort();

  const allSizes = Array.from(
    new Set(products.flatMap((product) => getArray(product.sizes)))
  ).sort();

  const allColors = Array.from(
    new Set(products.flatMap((product) => getArray(product.colors)))
  ).sort();

  function toggle(
    value: string,
    selected: string[],
    setter: (values: string[]) => void
  ) {
    setter(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  }

  function FilterSection({
    title,
    values,
    selected,
    setter,
  }: {
    title: string;
    values: string[];
    selected: string[];
    setter: (values: string[]) => void;
  }) {
    return (
      <section style={{ marginBottom: 28 }}>
        <h2 style={heading}>{title}</h2>

        <div style={optionsGrid}>
          {values.map((value) => (
            <label key={value} style={optionStyle}>
              <input
                type="checkbox"
                checked={selected.includes(value)}
                onChange={() => toggle(value, selected, setter)}
                style={{ accentColor: "#d52d25" }}
              />
              <span>{value}</span>
            </label>
          ))}
        </div>
      </section>
    );
  }

  function applyFilters() {
    const params = new URLSearchParams();

    if (brands.length) params.set("brands", brands.join(","));
    if (types.length) params.set("types", types.join(","));
    if (sizes.length) params.set("sizes", sizes.join(","));
    if (colors.length) params.set("colors", colors.join(","));
    if (statuses.length) params.set("statuses", statuses.join(","));

    if (minPrice) params.set("min", minPrice);
    if (maxPrice) params.set("max", maxPrice);

    if (sort !== "recent") params.set("sort", sort);

    router.push(`/catalogo/todos?${params.toString()}`);
  }

  function clearFilters() {
    setBrands([]);
    setTypes([]);
    setSizes([]);
    setColors([]);
    setStatuses([]);
    setMinPrice("");
    setMaxPrice("");
    setSort("recent");
  }

  return (
    <main style={page}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <a href="/catalogo/todos" style={backLink}>
          ← VOLVER A PRODUCTOS
        </a>

        <p style={eyebrow}>OFFI STORE — FRESCOS X100PRE</p>
        <h1 style={title}>FILTRAR PRODUCTOS</h1>
        <p style={{ color: "#aaa", marginBottom: 35 }}>
          Combina varias opciones para encontrar exactamente lo que buscas.
        </p>

        {loading ? (
          <p style={{ color: "#aaa" }}>Cargando opciones...</p>
        ) : (
          <>
            <FilterSection
              title="MARCAS"
              values={allBrands}
              selected={brands}
              setter={setBrands}
            />

            <FilterSection
              title="TIPOS DE PRODUCTO"
              values={allTypes}
              selected={types}
              setter={setTypes}
            />

            <FilterSection
              title="TALLAS"
              values={allSizes}
              selected={sizes}
              setter={setSizes}
            />

            <FilterSection
              title="COLORES"
              values={allColors}
              selected={colors}
              setter={setColors}
            />

            <FilterSection
              title="ESTADO"
              values={[...PRODUCT_STATUSES]}
              selected={statuses}
              setter={setStatuses}
            />

            <section style={{ marginBottom: 30 }}>
              <h2 style={heading}>PRECIO (COP)</h2>

              <div style={priceGrid}>
                <input
                  type="number"
                  min="0"
                  placeholder="Precio mínimo"
                  value={minPrice}
                  onChange={(event) => setMinPrice(event.target.value)}
                  style={priceInput}
                />

                <input
                  type="number"
                  min="0"
                  placeholder="Precio máximo"
                  value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)}
                  style={priceInput}
                />
              </div>
            </section>

            <section style={{ marginBottom: 35 }}>
              <h2 style={heading}>ORDENAR POR</h2>

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                style={priceInput}
              >
                <option value="recent">Más recientes</option>
                <option value="low">Menor precio</option>
                <option value="high">Mayor precio</option>
              </select>
            </section>

            <div style={buttons}>
              <button onClick={clearFilters} style={clearButton}>
                LIMPIAR FILTROS
              </button>

              <button onClick={applyFilters} style={applyButton}>
                APLICAR FILTROS →
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

const page: React.CSSProperties = {
  minHeight: "80vh",
  background: "#101010",
  color: "#fff",
  padding: "45px 20px 75px",
};

const backLink: React.CSSProperties = {
  color: "#aaa",
  textDecoration: "none",
  fontSize: 12,
};

const eyebrow: React.CSSProperties = {
  color: "#d52d25",
  fontWeight: 800,
  letterSpacing: 3,
  fontSize: 12,
  marginTop: 45,
};

const title: React.CSSProperties = {
  fontSize: "clamp(36px, 7vw, 60px)",
  fontWeight: 900,
  margin: "10px 0",
};

const heading: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 900,
  letterSpacing: 1,
  marginBottom: 15,
};

const optionsGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
  gap: 10,
};

const optionStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  background: "#202020",
  border: "1px solid #383838",
  borderRadius: 7,
  padding: "12px",
  fontSize: 13,
  cursor: "pointer",
};

const priceGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 12,
};

const priceInput: React.CSSProperties = {
  width: "100%",
  padding: 13,
  background: "#202020",
  color: "#fff",
  border: "1px solid #383838",
  borderRadius: 7,
  outline: "none",
};

const buttons: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 12,
};

const clearButton: React.CSSProperties = {
  flex: 1,
  padding: 16,
  background: "#292929",
  border: "1px solid #444",
  borderRadius: 7,
  color: "#fff",
  fontWeight: 800,
  cursor: "pointer",
};

const applyButton: React.CSSProperties = {
  flex: 2,
  padding: 16,
  background: "#d52d25",
  border: "none",
  borderRadius: 7,
  color: "#fff",
  fontWeight: 900,
  cursor: "pointer",
};
