
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/lib/cart-context";

type StockRow = {
  product_id: string;
  size: string;
  color: string;
  quantity: number;
};

const money = (n: number) =>
  n > 0
    ? n.toLocaleString("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
      })
    : "Consultar precio";

const variantKey = (id: string, size: string, color: string) =>
  JSON.stringify([id, size, color]);

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart } = useCart();

  const [stock, setStock] = useState<Record<string, number>>({});
  const [stockLoaded, setStockLoaded] = useState(false);
  const [stockError, setStockError] = useState("");

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const cartCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  useEffect(() => {
    async function loadStock() {
      setStockLoaded(false);
      setStockError("");

      if (items.length === 0) {
        setStock({});
        setStockLoaded(true);
        return;
      }

      if (!supabase) {
        setStockError("No se pudo conectar con la tienda.");
        setStockLoaded(true);
        return;
      }

      const productIds = [...new Set(items.map((item) => item.id))];

      const { data, error } = await supabase
        .from("product_inventory")
        .select("product_id, size, color, quantity")
        .in("product_id", productIds);

      if (error) {
        console.error("Error consultando inventario:", error);
        setStockError("No pudimos verificar las existencias. Intenta nuevamente.");
        setStockLoaded(true);
        return;
      }

      const stockMap: Record<string, number> = {};

      (data as StockRow[]).forEach((row) => {
        stockMap[
          variantKey(row.product_id, row.size, row.color)
        ] = row.quantity;
      });

      setStock(stockMap);
      setStockLoaded(true);
    }

    loadStock();
  }, [items]);

  function availableQuantity(item: (typeof items)[number]) {
    return stock[
      variantKey(item.id, item.size, item.color)
    ] ?? 0;
  }

  const stockProblems = items.filter(
    (item) => item.quantity > availableQuantity(item)
  );

  const canCheckout =
    stockLoaded &&
    !stockError &&
    items.length > 0 &&
    stockProblems.length === 0;

  function increaseQuantity(
    item: (typeof items)[number]
  ) {
    const available = availableQuantity(item);

    if (item.quantity >= available) {
      alert("No hay más unidades disponibles de esta talla y color.");
      return;
    }

    updateQuantity(
      item.id,
      item.size,
      item.color,
      item.quantity + 1
    );
  }

  function sendWhatsApp() {
    if (!canCheckout) {
      alert("Revisa las existencias antes de finalizar el pedido.");
      return;
    }

    const phone =
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573106068619";

    const details = items
      .map(
        (item, index) =>
          `${index + 1}. ${item.name}
Talla: ${item.size || "No especificada"}
Color: ${item.color || "No especificado"}
Cantidad: ${item.quantity}
Precio unitario: ${money(item.price)}
Subtotal: ${money(item.price * item.quantity)}`
      )
      .join("\n\n");

    const message = `Hola Offi Store, quiero realizar este pedido:

${details}

TOTAL: ${money(total)}

Quedo atento a la confirmación del pedido.`;

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
      "_blank"
    );
  }

  return (
    <main className="detail-page">
      <div className="detail-container">
        <p
          style={{
            color: "#d52d25",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 3,
          }}
        >
          OFFI STORE
        </p>

        <h1
          style={{
            fontFamily: "Barlow Condensed",
            fontSize: 46,
            fontWeight: 900,
            margin: "5px 0 10px",
            textTransform: "uppercase",
          }}
        >
          Mi carrito
        </h1>

        <p style={{ color: "#999", fontSize: 13, marginBottom: 25 }}>
          Revisa tus productos antes de realizar tu pedido.
        </p>

        <Link href="/" className="back-link">
          ← Seguir comprando
        </Link>

        {items.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "65px 20px",
              background: "#191919",
              border: "1px solid #303030",
              marginTop: 25,
            }}
          >
            <div style={{ fontSize: 45, marginBottom: 15 }}>🛒</div>

            <h2
              style={{
                fontFamily: "Barlow Condensed",
                fontSize: 28,
                marginBottom: 10,
              }}
            >
              TU CARRITO ESTÁ VACÍO
            </h2>

            <p style={{ color: "#999", fontSize: 13, marginBottom: 25 }}>
              Todavía no has agregado productos.
            </p>

            <Link
              href="/"
              style={{
                display: "inline-block",
                background: "#d52d25",
                color: "#fff",
                padding: "15px 25px",
                textDecoration: "none",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 1,
              }}
            >
              EXPLORAR CATÁLOGO
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div>
              {items.map((item) => {
                const available = availableQuantity(item);
                const exceedsStock = stockLoaded && item.quantity > available;

                return (
                  <article
                    key={`${item.id}-${item.size}-${item.color}`}
                    className="cart-product"
                  >
                    <div className="cart-image">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                        />
                      ) : (
                        <span style={{ color: "#777", fontSize: 11 }}>
                          Sin imagen
                        </span>
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 150 }}>
                      <h3
                        style={{
                          fontFamily: "Barlow Condensed",
                          fontSize: 23,
                          fontWeight: 800,
                          marginBottom: 10,
                        }}
                      >
                        {item.name}
                      </h3>

                      <p className="cart-detail">
                        Talla: {item.size || "No especificada"}
                      </p>

                      <p className="cart-detail">
                        Color: {item.color || "No especificado"}
                      </p>

                      <strong style={{ color: "#fff", fontSize: 16 }}>
                        {money(item.price)}
                      </strong>

                      {stockLoaded && (
                        <p
                          style={{
                            color: available > 0 ? "#aaa" : "#e14b43",
                            fontSize: 11,
                            marginTop: 8,
                          }}
                        >
                          {available > 0
                            ? `${available} unidades disponibles`
                            : "Sin existencias"}
                        </p>
                      )}

                      {exceedsStock && (
                        <p
                          style={{
                            color: "#e14b43",
                            fontSize: 12,
                            marginTop: 8,
                          }}
                        >
                          La cantidad supera las existencias disponibles.
                          Ajusta tu pedido.
                        </p>
                      )}

                      <div className="cart-controls">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              item.size,
                              item.color,
                              item.quantity - 1
                            )
                          }
                          disabled={item.quantity <= 1}
                          className="quantity-button"
                        >
                          −
                        </button>

                        <span style={{ fontSize: 14, fontWeight: 700 }}>
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => increaseQuantity(item)}
                          disabled={
                            !stockLoaded ||
                            stockError !== "" ||
                            item.quantity >= available
                          }
                          className="quantity-button"
                        >
                          +
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            removeItem(item.id, item.size, item.color)
                          }
                          className="remove-button"
                        >
                          ELIMINAR
                        </button>
                      </div>

                      <p
                        style={{
                          color: "#fff",
                          fontSize: 12,
                          marginTop: 13,
                        }}
                      >
                        Subtotal:{" "}
                        <strong>
                          {money(item.price * item.quantity)}
                        </strong>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="cart-summary">
              <h2
                style={{
                  fontFamily: "Barlow Condensed",
                  fontSize: 25,
                  marginBottom: 20,
                }}
              >
                RESUMEN DEL PEDIDO
              </h2>

              <div className="summary-line">
                <span>Productos</span>
                <span>{cartCount}</span>
              </div>

              <div className="summary-line">
                <span>Envío</span>
                <span>Por confirmar</span>
              </div>

              <div
                style={{
                  borderTop: "1px solid #383838",
                  paddingTop: 20,
                  marginBottom: 22,
                }}
              >
                <p style={{ color: "#aaa", fontSize: 11, marginBottom: 8 }}>
                  TOTAL DE PRODUCTOS
                </p>

                <strong
                  style={{
                    fontSize: 25,
                    fontFamily: "Barlow Condensed",
                  }}
                >
                  {money(total)}
                </strong>
              </div>

              {stockError && (
                <p className="stock-warning">{stockError}</p>
              )}

              {!stockLoaded && (
                <p style={{ color: "#aaa", fontSize: 12, marginBottom: 12 }}>
                  Verificando existencias...
                </p>
              )}

              {stockLoaded && stockProblems.length > 0 && (
                <p className="stock-warning">
                  Hay productos con cantidades superiores al inventario.
                  Corrige las cantidades para continuar.
                </p>
              )}

              <button
                type="button"
                className="detail-order"
                onClick={sendWhatsApp}
                disabled={!canCheckout}
              >
                {canCheckout
                  ? "FINALIZAR PEDIDO"
                  : "VERIFICAR PEDIDO"}
              </button>

              <p
                style={{
                  color: "#888",
                  fontSize: 10,
                  lineHeight: 1.7,
                  marginTop: 15,
                }}
              >
                El envío se confirma según tu ciudad y disponibilidad.
                El pedido se enviará a nuestro WhatsApp.
              </p>

              <button
                type="button"
                onClick={clearCart}
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: 22,
                  padding: 12,
                  background: "transparent",
                  border: "1px solid #444",
                  color: "#aaa",
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                VACIAR CARRITO
              </button>
            </aside>
          </div>
        )}

        <p
          style={{
            textAlign: "center",
            color: "#777",
            fontSize: 10,
            marginTop: 50,
            letterSpacing: 1,
          }}
        >
          OFFI STORE — FRESCOS X100PRE
        </p>
      </div>

      <style jsx>{`
        .cart-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 300px;
          gap: 30px;
          align-items: start;
          margin-top: 25px;
        }

        .cart-product {
          display: flex;
          gap: 20px;
          padding: 18px;
          margin-bottom: 15px;
          background: #191919;
          border: 1px solid #303030;
          flex-wrap: wrap;
        }

        .cart-image {
          width: 125px;
          height: 135px;
          flex-shrink: 0;
          background: #242424;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .cart-image img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .cart-detail {
          color: #aaa;
          font-size: 12px;
          margin-bottom: 6px;
        }

        .cart-controls {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 18px;
          flex-wrap: wrap;
        }

        .quantity-button {
          width: 34px;
          height: 34px;
          background: #252525;
          color: #fff;
          border: 1px solid #444;
          cursor: pointer;
        }

        .quantity-button:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .remove-button {
          background: transparent;
          border: none;
          color: #e14b43;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .cart-summary {
          background: #191919;
          border: 1px solid #303030;
          padding: 22px;
        }

        .summary-line {
          display: flex;
          justify-content: space-between;
          color: #aaa;
          font-size: 12px;
          margin-bottom: 15px;
        }

        .stock-warning {
          color: #e14b43;
          font-size: 12px;
          line-height: 1.5;
          margin-bottom: 14px;
        }

        @media (max-width: 750px) {
          .cart-layout {
            grid-template-columns: 1fr;
          }

          .cart-image {
            width: 105px;
            height: 120px;
          }
        }
      `}</style>
    </main>
  );
}
