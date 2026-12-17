
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  size: string;
  color: string;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string, size: string, color: string) => void;
  updateQuantity: (
    id: string,
    size: string,
    color: string,
    quantity: number
  ) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("offi-cart");
      if (saved) setItems(JSON.parse(saved));
    } catch {
      localStorage.removeItem("offi-cart");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("offi-cart", JSON.stringify(items));
    }
  }, [items, loaded]);

  function addItem(item: CartItem) {
    setItems((current) => {
      const existing = current.find(
        (p) =>
          p.id === item.id &&
          p.size === item.size &&
          p.color === item.color
      );

      if (existing) {
        return current.map((p) =>
          p.id === item.id &&
          p.size === item.size &&
          p.color === item.color
            ? { ...p, quantity: p.quantity + item.quantity }
            : p
        );
      }

      return [...current, item];
    });
  }

  function removeItem(id: string, size: string, color: string) {
    setItems((current) =>
      current.filter(
        (p) => !(p.id === id && p.size === size && p.color === color)
      )
    );
  }

  function updateQuantity(
    id: string,
    size: string,
    color: string,
    quantity: number
  ) {
    if (quantity < 1) return;

    setItems((current) =>
      current.map((p) =>
        p.id === id && p.size === size && p.color === color
          ? { ...p, quantity }
          : p
      )
    );
  }

  function clearCart() {
    setItems([]);
  }

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart debe usarse dentro de CartProvider");
  }

  return context;
}
