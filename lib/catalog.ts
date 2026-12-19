
export type Department = "Ropa" | "Calzado" | "Accesorios";

export type ProductDetails = {
  department: Department;
  gender: string;
  type: string;
  brand: string;
};

export type CatalogProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  image_urls?: string[] | string | null;
  sizes: string[] | string | null;
  colors: string[] | string | null;
  status: string;
  description?: string | null;
  created_at?: string;
};

const clothingTypes = [
  "Camisetas",
  "Pantalonetas",
  "Sudaderas",
  "Bermudas",
  "Jeans",
  "Busos",
  "Chaquetas",
  "Conjuntos",
  "Otros",
];

const footwearTypes = [
  "Tenis",
  "Chanclas",
  "Sandalias",
  "Otros",
];

const accessoryTypes = [
  "Gorras",
  "Relojes",
  "Gafas",
  "Bolsos",
  "Cadenas",
  "Medias",
  "Otros",
];

function inferDepartment(type: string): Department {
  if (clothingTypes.includes(type)) return "Ropa";
  if (footwearTypes.includes(type)) return "Calzado";
  if (accessoryTypes.includes(type)) return "Accesorios";

  return "Ropa";
}

export function getProductDetails(
  category: string | null | undefined
): ProductDetails {
  const parts = (category || "")
    .split("|||")
    .map((part) => part.trim());

  if (parts.length >= 4) {
    return {
      department: parts[0] as Department,
      gender: parts[1],
      type: parts[2],
      brand: parts.slice(3).join("|||"),
    };
  }

  if (parts.length === 3) {
    return {
      department: parts[0] as Department,
      gender: parts[1],
      type: parts[2],
      brand: "",
    };
  }

  if (parts.length === 2) {
    return {
      department: inferDepartment(parts[1]),
      gender: parts[0],
      type: parts[1],
      brand: "",
    };
  }

  const type = parts[0] || "Otros";

  return {
    department: inferDepartment(type),
    gender: "",
    type,
    brand: "",
  };
}

export function getArray(
  value: string[] | string | null | undefined
): string[] {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  const text = value.trim();

  if (!text) return [];

  try {
    const parsed = JSON.parse(text);

    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }

    if (typeof parsed === "string") {
      return [parsed.trim()].filter(Boolean);
    }
  } catch {
    // Si no es JSON, se interpreta como texto separado por comas.
  }

  return text.split(",").map((item) => item.trim()).filter(Boolean);
}

export function getProductImages(product: CatalogProduct): string[] {
  const images = getArray(product.image_urls ?? null);

  if (images.length > 0) return images;

  return product.image_url ? [product.image_url] : [];
}

export const PRODUCT_BRANDS = [
  "Nike",
  "Jordan",
  "Adidas",
  "Fashion Nova",
  "Monastery",
  "Otras",
];

export const PRODUCT_DEPARTMENTS: Department[] = [
  "Ropa",
  "Calzado",
  "Accesorios",
];

export const PRODUCT_GENDERS = ["Hombre", "Mujer"];

export const PRODUCT_STATUSES = [
  "Disponible",
  "Bajo encargo",
  "Agotado",
];

export const PRODUCT_TYPES = {
  Ropa: clothingTypes,
  Calzado: footwearTypes,
  Accesorios: accessoryTypes,
};
