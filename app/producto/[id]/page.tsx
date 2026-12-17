
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/lib/cart-context";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  image_urls?: string[] | string | null;
  sizes: string[] | string | null;
  colors: string[] | string | null;
  status: "Disponible" | "Bajo encargo" | "Agotado" | string;
  description: string | null;
};

type InventoryRow = {
  size: string;
  color: string;
  quantity: number;
};

function cleanOption(value: unknown): string {
  return String(value).trim();
}

function options(value: string[] | string | null): string[] {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.map(cleanOption).filter(Boolean);
  }

  const text = value.trim();

  try {
    const parsed = JSON.parse(text);

    if (Array.isArray(parsed)) {
      return parsed.map(cleanOption).filter(Boolean);
    }

    if (typeof parsed === "string") {
      return [cleanOption(parsed)].filter(Boolean);
    }
  } catch {
    // Se limpia como texto normal.
  }

  return text.split(",").map(cleanOption).filter(Boolean);
}

function productImages(product: Product): string[] {
  const images = options(product.image_urls ?? null);
  if (images.length > 0) return images;

  return product.image_url ? [product.image_url] : [];
}

function money(value: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ProductPage() {
  const params = useParams();
  const id = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [selectedImage, setSelectedImage] = useState("");
  const { addItem } = useCart();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      setError("");

      if (!supabase) {
        setError("No se pudo conectar con la tienda.");
        setLoading(false);
        return;
      }

      const { data, error: productError } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

      if (productError || !data) {
        setError("No encontramos este producto.");
        setLoading(false);
        return;
      }

      const item = data as Product;
      setProduct(item);

      const images = productImages(item);
      setSelectedImage(images[0] || "");

      const { data: stockData, error: stockError } = await supabase
        .from("product_inventory")
        .select("size, color, quantity")
        .eq("product_id", id);

      if (stockError) {
        console.error("Error cargando inventario:", stockError);
        setError("No pudimos consultar las existencias del producto.");
        setLoading(false);
        return;
      }

      const stock = (stockData || []) as InventoryRow[];
      setInventory(stock);

      const firstAvailable = stock.find((row) => row.quantity > 0);

      if (firstAvailable) {
        setSize(firstAvailable.size);
        setColor(firstAvailable.color);
      } else {
        setSize(options(item.sizes)[0] || "");
        setColor(options(item.colors)[0] || "");
      }

      setLoading(false);
    }

    if (id) loadProduct();
  }, [id]);

  const availableSizes =
    options(product?.sizes ?? null).length > 0
      ? options(product?.sizes ?? null)
      : [...new Set(inventory.map((row) => row.size).filter(Boolean))];

  const availableColors =
    options(product?.colors ?? null).length > 0
      ? options(product?.colors ?? null)
      : [...new Set(inventory.map((row) => row.color).filter(Boolean))];

  const selectedStock = inventory.find(
    (row) => row.size === size && row.color === color
  );

  const selectedQuantity = selectedStock?.quantity ?? 0;

  function hasStock(selectedSize: string, selectedColor: string) {
    return inventory.some(
      (row) =>
        row.size === selectedSize &&
        row.color === selectedColor &&
        row.quantity > 0
    );
  }

  function previousImage() {
    if (!product) return;

    const images = productImages(product);
    if (images.length < 2) return;

    const current = images.indexOf(selectedImage);
    const previous = (current - 1 + images.length) % images.length;

    setSelectedImage(images[previous]);
  }

  function nextImage() {
    if (!product) return;

    const images = productImages(product);
    if (images.length < 2) return;

    const current = images.indexOf(selectedImage);
    const next = (current + 1) % images.length;

    setSelectedImage(images[next]);
  }

  function selectSize(item: string) {
    setSize(item);

    if (!hasStock(item, color)) {
      const availableColor = availableColors.find((c) =>
        hasStock(item, c)
      );

      if (availableColor) setColor(availableColor);
    }
  }

  function selectColor(item: string) {
    setColor(item);

    if (!hasStock(size, item)) {
      const availableSize = availableSizes.find((s) =>
        hasStock(s, item)
      );

      if (availableSize) setSize(availableSize);
    }
  }

  function addToCart() {
    if (!product || selectedQuantity <= 0) return;

    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: selectedImage || product.image_url,
      size,
      color,
      quantity: 1,
    });

    alert("¡Producto agregado al carrito!");
  }

  function orderWhatsApp() {
    if (!product || selectedQuantity <= 0) return;

    const phone =
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573106068619";

    const productUrl = window.location.href;

    const message = `Hola Offi Store, quiero pedir este producto:

${product.name}

Color: ${color || "No especificado"}
Talla: ${size || "No especificada"}
Precio: ${money(product.price)}

Link: ${productUrl}

Quedo atento a la confirmación del pedido.`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  }

  if (loading) {
    return (
      <main className="detail-page">
        <div className="detail-container">
          <p>Cargando producto...</p>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="detail-page">
        <div className="detail-container">
          <h2>{error || "Producto no encontrado"}</h2>
          <Link href="/">Volver a la tienda</Link>
        </div>
      </main>
    );
  }

  const agotado =
    product.status === "Agotado" ||
    inventory.length === 0 ||
    !inventory.some((row) => row.quantity > 0);

  const images = productImages(product);
  const canBuy = !agotado && selectedQuantity > 0;

  return (
    <main className="detail-page">
      <div className="detail-container">
        <Link href="/" className="back-link">
          ← Volver a la tienda
        </Link>

        <div className="detail-grid">
          <div style={{ position: "relative", width: "100%" }}>
            <div className="detail-image">
              {selectedImage ? (
                <img src={selectedImage} alt={product.name} />
              ) : (
                <div className="image-placeholder">
                  Sin imagen disponible
                </div>
              )}
            </div>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={previousImage}
                  aria-label="Fotografía anterior"
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: "44px",
                    height: "44px",
                    border: "none",
                    borderRadius: "50%",
                    background: "rgba(0,0,0,0.75)",
                    color: "#fff",
                    fontSize: "30px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  ‹
                </button>

                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Fotografía siguiente"
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: "44px",
                    height: "44px",
                    border: "none",
                    borderRadius: "50%",
                    background: "rgba(0,0,0,0.75)",
                    color: "#fff",
                    fontSize: "30px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  ›
                </button>
              </>
            )}

            {images.length > 1 && (
              <p
                style={{
                  textAlign: "center",
                  fontSize: "12px",
                  color: "#777",
                  marginTop: "10px",
                }}
              >
                {images.indexOf(selectedImage) + 1} / {images.length}
              </p>
            )}
          </div>

          <div className="detail-info">
            <p className="category">{product.category}</p>

            <h1>{product.name}</h1>

            <h2>{money(product.price)}</h2>

            <p className="product-description">
              {product.description || "Producto original de Offi Store."}
            </p>

            <p className="product-status">
              Estado: <strong>{agotado ? "Agotado" : product.status}</strong>
            </p>

            {availableColors.length > 0 && (
              <div className="variant">
                <h3>Color</h3>
                <div className="variant-options">
                  {availableColors.map((item) => {
                    const disabled =
                      !availableSizes.some((s) => hasStock(s, item));

                    return (
                      <button
                        type="button"
                        key={item}
                        disabled={disabled}
                        className={color === item ? "selected" : ""}
                        onClick={() => selectColor(item)}
                        style={{
                          opacity: disabled ? 0.35 : 1,
                          cursor: disabled ? "not-allowed" : "pointer",
                          textDecoration: disabled ? "line-through" : "none",
                        }}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {availableSizes.length > 0 && (
              <div className="variant">
                <h3>Talla</h3>
                <div className="variant-options">
                  {availableSizes.map((item) => {
                    const disabled =
                      !availableColors.some((c) => hasStock(item, c));

                    return (
                      <button
                        type="button"
                        key={item}
                        disabled={disabled}
                        className={size === item ? "selected" : ""}
                        onClick={() => selectSize(item)}
                        style={{
                          opacity: disabled ? 0.35 : 1,
                          cursor: disabled ? "not-allowed" : "pointer",
                          textDecoration: disabled ? "line-through" : "none",
                        }}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p style={{ marginTop: "16px", fontWeight: 600 }}>
              {agotado
                ? "Producto agotado"
                : selectedQuantity > 0
                  ? `Disponibles: ${selectedQuantity} unidades`
                  : "Selecciona una talla y color disponibles"}
            </p>

            <button
              type="button"
              className="detail-order"
              onClick={orderWhatsApp}
              disabled={!canBuy}
            >
              {!canBuy ? "PRODUCTO AGOTADO" : "PEDIR POR WHATSAPP"}
            </button>

            <button
              type="button"
              className="detail-order"
              onClick={addToCart}
              disabled={!canBuy}
              style={{ marginTop: 12 }}
            >
              {!canBuy ? "PRODUCTO AGOTADO" : "AGREGAR AL CARRITO"}
            </button>

            <p className="detail-shipping">
              Envíos a toda Colombia.
              <br />
              Entrega inmediata en Cali según disponibilidad.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
