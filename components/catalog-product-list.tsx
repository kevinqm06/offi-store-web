
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  getArray,
  getProductDetails,
  getProductImages,
  type CatalogProduct,
  type Department,
} from "@/lib/catalog";

type Props = {
  department?: Department;
  gender?: string;
  title: string;
  description?: string;
};

type Filters = {
  brands: string[];
  types: string[];
  sizes: string[];
  colors: string[];
  statuses: string[];
  min: string;
  max: string;
  sort: string;
};

const emptyFilters: Filters = {
  brands: [],
  types: [],
  sizes: [],
  colors: [],
  statuses: [],
  min: "",
  max: "",
  sort: "recent",
};

function readFilters(): Filters {
  const params = new URLSearchParams(window.location.search);

  return {
    brands: params.get("brands")?.split(",").filter(Boolean) || [],
    types: params.get("types")?.split(",").filter(Boolean) || [],
    sizes: params.get("sizes")?.split(",").filter(Boolean) || [],
    colors: params.get("colors")?.split(",").filter(Boolean) || [],
    statuses: params.get("statuses")?.split(",").filter(Boolean) || [],
    min: params.get("min") || "",
    max: params.get("max") || "",
    sort: params.get("sort") || "recent",
  };
}

export default function CatalogProductList({
  department,
  gender,
  title,
  description,
}: Props) {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setError("");

      const currentFilters = readFilters();
      setFilters(currentFilters);

      if (!supabase) {
        setError("No se pudo conectar con la tienda.");
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (queryError) {
        console.error("Error cargando productos:", queryError);
        setError("No pudimos cargar los productos.");
        setLoading(false);
        return;
      }

      const allProducts = (data || []) as CatalogProduct[];

      let result = allProducts.filter((product) => {
        const details = getProductDetails(product.category);

        if (department && details.department !== department) {
          return false;
        }

        if (
          gender &&
          details.gender.toLowerCase() !== gender.toLowerCase()
        ) {
          return false;
        }

        if (
          currentFilters.brands.length &&
          !currentFilters.brands.includes(details.brand)
        ) {
          return false;
        }

        if (
          currentFilters.types.length &&
          !currentFilters.types.includes(details.type)
        ) {
          return false;
        }

        const productSizes = getArray(product.sizes);
        if (
          currentFilters.sizes.length &&
          !currentFilters.sizes.some((size) => productSizes.includes(size))
        ) {
          return false;
        }

        const productColors = getArray(product.colors);
        if (
          currentFilters.colors.length &&
          !currentFilters.colors.some((color) =>
            productColors.includes(color)
          )
        ) {
          return false;
        }

        if (
          currentFilters.statuses.length &&
          !currentFilters.statuses.includes(product.status)
        ) {
          return false;
        }

        const price = Number(product.price);

        if (
          currentFilters.min !== "" &&
          price < Number(currentFilters.min)
        ) {
          return false;
        }

        if (
          currentFilters.max !== "" &&
          price > Number(currentFilters.max)
        ) {
          return false;
        }

        return true;
      });

      if (currentFilters.sort === "low") {
        result.sort((a, b) => Number(a.price) - Number(b.price));
      } else if (currentFilters.sort === "high") {
        result.sort((a, b) => Number(b.price) - Number(a.price));
      } else {
        result.sort((a, b) => {
          const dateA = new Date(a.created_at || 0).getTime();
          const dateB = new Date(b.created_at || 0).getTime();
          return dateB - dateA;
        });
      }

      setProducts(result);
      setLoading(false);
    }

    loadProducts();
  }, [department, gender]);

  function money(value: number) {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(value);
  }

  const activeFilters =
    filters.brands.length +
    filters.types.length +
    filters.sizes.length +
    filters.colors.length +
    filters.statuses.length +
    (filters.min ? 1 : 0) +
    (filters.max ? 1 : 0) +
    (filters.sort !== "recent" ? 1 : 0);

  const filtersUrl =
    activeFilters > 0 && !department && !gender
      ? "/catalogo/filtros"
      : "/catalogo/filtros";

  return (
    <main
      style={{
        minHeight: "75vh",
        background: "#101010",
        color: "#fff",
        padding: "35px 20px 70px",
      }}
    >
      <div style={{ maxWidth: "1250px", margin: "0 auto" }}>
        <Link
          href="/"
          style={{
            color: "#aaa",
            textDecoration: "none",
            fontSize: "13px",
          }}
        >
          ← VOLVER AL INICIO
        </Link>

        <div style={{ margin: "40px 0 25px" }}>
          <p
            style={{
              color: "#d52d25",
              fontSize: "12px",
              fontWeight: 800,
              letterSpacing: "3px",
            }}
          >
            OFFI STORE — FRESCOS X100PRE
          </p>

          <h1
            style={{
              fontSize: "clamp(35px, 6vw, 58px)",
              fontWeight: 900,
              margin: "10px 0",
            }}
          >
            {title}
          </h1>

          {description && (
            <p style={{ color: "#aaa", fontSize: "14px" }}>
              {description}
            </p>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 25,
          }}
        >
          <p style={{ color: "#aaa", fontSize: "13px" }}>
            {loading ? "Cargando..." : `${products.length} productos`}
          </p>

          <Link
            href={filtersUrl}
            style={{
              background: "#d52d25",
              color: "#fff",
              padding: "12px 18px",
              borderRadius: 6,
              textDecoration: "none",
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: 1,
            }}
          >
            <span>☷ FILTRAR PRODUCTOS</span>
            {activeFilters > 0 ? ` (${activeFilters})` : ""}
          </Link>
        </div>

        {activeFilters > 0 && (
          <div style={{ marginBottom: 20, color: "#aaa", fontSize: 12 }}>
            Tienes {activeFilters} opciones de filtro seleccionadas.
            <Link
              href="/catalogo/filtros"
              style={{ color: "#fff", marginLeft: 8 }}
            >
              Modificar filtros
            </Link>
          </div>
        )}

        {loading ? (
          <p style={{ color: "#aaa" }}>Cargando productos...</p>
        ) : error ? (
          <p style={{ color: "#ff7777" }}>{error}</p>
        ) : products.length === 0 ? (
          <div
            style={{
              padding: "55px 20px",
              textAlign: "center",
              background: "#1c1c1c",
              borderRadius: "12px",
            }}
          >
            <h2 style={{ fontSize: "22px" }}>
              No encontramos productos.
            </h2>
            <p style={{ color: "#aaa", marginTop: "10px" }}>
              Prueba cambiando los filtros o vuelve más tarde.
            </p>
            <Link
              href="/catalogo/filtros"
              style={{
                display: "inline-block",
                marginTop: 20,
                color: "#fff",
                background: "#d52d25",
                padding: "12px 18px",
                borderRadius: 6,
                textDecoration: "none",
                fontWeight: 800,
              }}
            >
              CAMBIAR FILTROS
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
              gap: "18px",
            }}
          >
            {products.map((product) => {
              const images = getProductImages(product);
              const details = getProductDetails(product.category);
              const agotado = product.status === "Agotado";

              return (
                <Link
                  key={product.id}
                  href={`/producto/${product.id}`}
                  style={{
                    display: "block",
                    color: "#fff",
                    textDecoration: "none",
                    background: "#1d1d1d",
                    border: "1px solid #303030",
                    borderRadius: "10px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      aspectRatio: "4 / 5",
                      background: "#292929",
                    }}
                  >
                    {images[0] ? (
                      <img
                        src={images[0]}
                        alt={product.name}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          height: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#888",
                          fontSize: "13px",
                        }}
                      >
                        Sin imagen
                      </div>
                    )}

                    {agotado && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: "rgba(0,0,0,0.58)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 900,
                          letterSpacing: "2px",
                        }}
                      >
                        AGOTADO
                      </div>
                    )}

                    {!agotado && product.status === "Bajo encargo" && (
                      <span
                        style={{
                          position: "absolute",
                          top: "10px",
                          left: "10px",
                          background: "#d52d25",
                          color: "#fff",
                          padding: "6px 9px",
                          fontSize: "10px",
                          fontWeight: 800,
                          borderRadius: "4px",
                        }}
                      >
                        BAJO ENCARGO
                      </span>
                    )}
                  </div>

                  <div style={{ padding: "15px" }}>
                    <p
                      style={{
                        color: "#999",
                        fontSize: "10px",
                        letterSpacing: "1px",
                        textTransform: "uppercase",
                      }}
                    >
                      {details.brand || details.type}
                    </p>

                    <h2
                      style={{
                        fontSize: "16px",
                        fontWeight: 700,
                        margin: "7px 0",
                      }}
                    >
                      {product.name}
                    </h2>

                    <p
                      style={{
                        fontSize: "17px",
                        fontWeight: 900,
                        marginTop: "12px",
                      }}
                    >
                      {money(Number(product.price))}
                    </p>

                    <p
                      style={{
                        color: "#d52d25",
                        fontSize: "11px",
                        fontWeight: 800,
                        marginTop: "12px",
                        letterSpacing: "1px",
                      }}
                    >
                      VER PRODUCTO →
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
