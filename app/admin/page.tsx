
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  brand?: string | null;
  price: number;
  image_url: string | null;
  image_urls?: string[] | string | null;
  sizes: string[] | string | null;
  colors: string[] | string | null;
  status: string;
  description: string | null;
  cost_price?: number;
  shipping_cost?: number;
};

type InventoryRow = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  quantity: number;
};

type Sale = {
  id: string;
  product_id: string | null;
  product_name: string;
  size: string | null;
  color: string | null;
  quantity: number;
  sale_price: number;
  cost_price: number;
  shipping_cost: number;
  profit: number;
  customer_name: string | null;
  customer_phone: string | null;
  sale_date: string;
};

type Expense = {
  id: string;
  description: string;
  amount: number;
  expense_date: string;
  category: string | null;
};

const departments = ["Ropa", "Calzado", "Accesorios"];
const genders = ["Hombre", "Mujer"];

const clothingTypes = [
  "Camisetas", "Pantalonetas", "Sudaderas", "Bermudas",
  "Jeans", "Busos", "Chaquetas", "Conjuntos", "Otros",
];

const footwearTypes = ["Tenis", "Chanclas", "Sandalias", "Otros"];

const accessoryTypes = [
  "Gorras", "Relojes", "Gafas", "Bolsos",
  "Cadenas", "Medias", "Otros",
];

const brands = [
  "Nike",
  "Jordan",
  "Adidas",
  "Fashion Nova",
  "Monastery",
  "Otras",
];

const empty = {
  name: "",
  department: "Ropa",
  gender: "Hombre",
  category: "Camisetas",
  brand: "Nike",
  otherBrand: "",
  price: "",
  cost_price: "",
  shipping_cost: "",
  image_url: "",
  sizes: "S, M, L, XL",
  colors: "Negro",
  status: "Disponible",
  description: "",
};

const emptySale = {
  product_id: "",
  size: "",
  color: "",
  quantity: "1",
  sale_price: "",
  cost_price: "",
  shipping_cost: "0",
  customer_name: "",
  customer_phone: "",
};

const emptyExpense = {
  description: "",
  amount: "",
  category: "Otros",
};

function parseList(value: string[] | string | null | undefined): string[] {
  if (Array.isArray(value)) return value;
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {}

  return value.split(",").map(x => x.trim()).filter(Boolean);
}

function stockKey(size: string, color: string) {
  return `${size}|||${color}`;
}

function money(value: number) {
  return Number(value || 0).toLocaleString("es-CO", {
    maximumFractionDigits: 0,
  });
}

function getProductDetails(category: string, savedBrand?: string | null) {
  const parts = (category || "").split("|||");

  // Formato actual: Departamento|||Género|||Tipo
  if (parts.length >= 3) {
    return {
      department: parts[0] || "Ropa",
      gender: parts[1] || "Hombre",
      category: parts[2] || "Otros",
      brand: savedBrand || (parts.length >= 4 ? parts.slice(3).join("|||") : "Sin marca"),
    };
  }

  // Formato anterior: Hombre|||Camisetas
  if (parts.length === 2) {
    const oldSection = parts[0];
    const oldCategory = parts[1];

    if (oldSection === "Hombre" || oldSection === "Mujer") {
      return {
        department: "Ropa",
        gender: oldSection,
        category: oldCategory,
        brand: savedBrand || "Sin marca",
      };
    }

    if (oldSection === "Accesorios") {
      return {
        department: "Accesorios",
        gender: "General",
        category: oldCategory,
        brand: savedBrand || "Sin marca",
      };
    }

    if (oldSection === "Zapatos y chanclas") {
      return {
        department: "Calzado",
        gender: "Hombre",
        category: oldCategory,
        brand: savedBrand || "Sin marca",
      };
    }
  }

  // Compatibilidad con categorías antiguas.
  const oldCategory = category || "Otros";

  if (["Gorras", "Relojes", "Gafas", "Bolsos", "Cadenas", "Medias"].includes(oldCategory)) {
    return {
      department: "Accesorios",
      gender: "General",
      category: oldCategory,
      brand: savedBrand || "Sin marca",
    };
  }

  if (["Calzado", "Tenis", "Chanclas", "Sandalias"].includes(oldCategory)) {
    return {
      department: "Calzado",
      gender: "Hombre",
      category: oldCategory === "Calzado" ? "Tenis" : oldCategory,
      brand: savedBrand || "Sin marca",
    };
  }

  return {
    department: "Ropa",
    gender: "Hombre",
    category: oldCategory,
    brand: savedBrand || "Sin marca",
  };
}

function formatProductCategory(category: string, brand?: string | null) {
  const p = getProductDetails(category, brand);

  if (p.department === "Accesorios") {
    return `Accesorios · ${p.category} · ${p.brand}`;
  }

  return `${p.department} · ${p.gender} · ${p.category} · ${p.brand}`;
}

const menu = [
  { id: "inicio", icon: "⌂", title: "Resumen general", subtitle: "Estado de tu negocio" },
  { id: "productos", icon: "▣", title: "Productos", subtitle: "Administrar catálogo" },
  { id: "inventario", icon: "▤", title: "Inventario", subtitle: "Tallas, colores y existencias" },
  { id: "ventas", icon: "↗", title: "Ventas", subtitle: "Historial de ventas" },
  { id: "ganancias", icon: "$", title: "Ganancias", subtitle: "Ingresos y utilidad" },
  { id: "gastos", icon: "▧", title: "Gastos", subtitle: "Gastos del negocio" },
  { id: "configuracion", icon: "⚙", title: "Configuración", subtitle: "Tu cuenta y seguridad" },
];

export default function Admin() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [items, setItems] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [section, setSection] = useState("inicio");
  const [form, setForm] = useState(empty);
  const [stockRows, setStockRows] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);

  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showSaleForm, setShowSaleForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [registeringSale, setRegisteringSale] = useState(false);
  const [registeringExpense, setRegisteringExpense] = useState(false);

  const [saleForm, setSaleForm] = useState(emptySale);
  const [expenseForm, setExpenseForm] = useState(emptyExpense);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  useEffect(() => {
    const urls = selectedFiles.map(file => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [selectedFiles]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function load() {
    if (!supabase) return;

    setLoading(true);

    const [productsResult, inventoryResult, salesResult, expensesResult] =
      await Promise.all([
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("product_inventory").select("*"),
        supabase.from("sales").select("*").order("sale_date", { ascending: false }),
        supabase.from("business_expenses").select("*").order("expense_date", { ascending: false }),
      ]);

    if (productsResult.error) {
      setNotice("Error cargando productos: " + productsResult.error.message);
      setLoading(false);
      return;
    }

    if (inventoryResult.error) {
      setNotice("Error cargando inventario: " + inventoryResult.error.message);
      setLoading(false);
      return;
    }

    if (salesResult.error) {
      setNotice("Error cargando ventas: " + salesResult.error.message);
      setLoading(false);
      return;
    }

    if (expensesResult.error) {
      setNotice("Error cargando gastos: " + expensesResult.error.message);
      setLoading(false);
      return;
    }

    setItems((productsResult.data || []) as Product[]);
    setInventory((inventoryResult.data || []) as InventoryRow[]);
    setSales((salesResult.data || []) as Sale[]);
    setExpenses((expensesResult.data || []) as Expense[]);
    setLoading(false);
  }

  useEffect(() => {
    if (session) load();
  }, [session]);

  const stats = useMemo(() => {
    const totalSales = sales.reduce((sum, sale) => sum + Number(sale.quantity || 0), 0);
    const revenue = sales.reduce(
      (sum, sale) => sum + Number(sale.sale_price || 0) * Number(sale.quantity || 0),
      0
    );
    const profit = sales.reduce((sum, sale) => sum + Number(sale.profit || 0), 0);
    const stock = inventory.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
    const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

    return {
      total: items.length,
      available: items.filter(p => p.status === "Disponible").length,
      ordered: items.filter(p => p.status === "Bajo encargo").length,
      soldOut: items.filter(p => p.status === "Agotado").length,
      totalSales,
      revenue,
      profit,
      stock,
      totalExpenses,
      netProfit: profit - totalExpenses,
    };
  }, [items, inventory, sales, expenses]);

  const productSizes = useMemo(() => parseList(form.sizes), [form.sizes]);
  const productColors = useMemo(() => parseList(form.colors), [form.colors]);

  const availableTypes =
    form.department === "Ropa"
      ? clothingTypes
      : form.department === "Calzado"
        ? footwearTypes
        : accessoryTypes;

  const saleProduct = items.find(p => p.id === saleForm.product_id);
  const saleVariants = inventory.filter(row => row.product_id === saleForm.product_id);

  const selectedSaleStock = saleVariants.find(
    row => row.size === saleForm.size && row.color === saleForm.color
  );

  function goTo(id: string) {
    setSection(id);
    setShowProductForm(false);
    setShowSaleForm(false);
    setShowExpenseForm(false);
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function login(e: FormEvent) {
    e.preventDefault();

    if (!supabase) {
      setNotice("Configura Supabase en .env.local primero.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setNotice(error?.message || "");
  }

  async function updatePassword(e: FormEvent) {
    e.preventDefault();

    if (!supabase || newPassword.length < 8) {
      setNotice("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    setNotice(error?.message || "Contraseña actualizada correctamente.");
    if (!error) setNewPassword("");
    setChangingPassword(false);
  }

  function closeProductForm() {
    setShowProductForm(false);
    setEditing(null);
    setForm(empty);
    setStockRows({});
    setSelectedFiles([]);
    setExistingImages([]);
  }

  function openNewProduct() {
    setEditing(null);
    setForm(empty);
    setStockRows({});
    setSelectedFiles([]);
    setExistingImages([]);
    setShowProductForm(true);
    setShowSaleForm(false);
    setShowExpenseForm(false);
    setNotice("");
  }

  function updateDepartment(value: string) {
    const firstType =
      value === "Ropa"
        ? clothingTypes[0]
        : value === "Calzado"
          ? footwearTypes[0]
          : accessoryTypes[0];

    setForm(current => ({
      ...current,
      department: value,
      gender: value === "Accesorios" ? "General" : "Hombre",
      category: firstType,
    }));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase || saving) return;

    setSaving(true);
    setNotice("");

    const finalBrand =
      form.brand === "Otras"
        ? form.otherBrand.trim()
        : form.brand;

    if (!finalBrand) {
      setNotice("Escribe el nombre de la marca.");
      setSaving(false);
      return;
    }

    let galleryUrls = [...existingImages];

    if (!galleryUrls.length && form.image_url.trim()) {
      galleryUrls.push(form.image_url.trim());
    }

    for (const file of selectedFiles) {
      const extension = file.name.split(".").pop() || "jpg";
      const filePath = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file);

      if (uploadError) {
        setNotice("Error subiendo imagen: " + uploadError.message);
        setSaving(false);
        return;
      }

      const { data } = supabase.storage.from("product-images").getPublicUrl(filePath);
      galleryUrls.push(data.publicUrl);
    }

    const sizes = productSizes;
    const colors = productColors;

    const categoryValue = [
      form.department,
      form.department === "Accesorios" ? "General" : form.gender,
      form.category,
    ].join("|||");

    const row = {
      name: form.name.trim(),
      category: categoryValue,
      brand: finalBrand,
      price: Number(form.price) || 0,
      cost_price: Number(form.cost_price) || 0,
      shipping_cost: Number(form.shipping_cost) || 0,
      image_url: galleryUrls[0] || null,
      image_urls: galleryUrls,
      sizes,
      colors,
      status: form.status,
      description: form.description.trim() || null,
    };

    const result = editing
      ? await supabase.from("products").update(row).eq("id", editing).select("id").single()
      : await supabase.from("products").insert(row).select("id").single();

    if (result.error || !result.data) {
      setNotice("No se pudo guardar el producto: " + (result.error?.message || "No se recibió el ID."));
      setSaving(false);
      return;
    }

    const productId = result.data.id;
    const stockSizes = sizes.length ? sizes : ["Única"];
    const stockColors = colors.length ? colors : ["Único"];

    const stockData = stockSizes.flatMap(size =>
      stockColors.map(color => ({
        product_id: productId,
        size,
        color,
        quantity: Math.max(0, Math.floor(Number(stockRows[stockKey(size, color)] || 0))),
      }))
    );

    if (stockData.length) {
      const { error: stockError } = await supabase
        .from("product_inventory")
        .upsert(stockData, { onConflict: "product_id,size,color" });

      if (stockError) {
        setNotice("El producto se guardó, pero hubo un error guardando existencias: " + stockError.message);
        setSaving(false);
        await load();
        return;
      }
    }

    const wasEditing = Boolean(editing);
    closeProductForm();
    await load();
    setNotice(wasEditing ? "Producto actualizado correctamente." : "Producto agregado correctamente.");
    setSaving(false);
  }

  function edit(p: Product) {
    setEditing(p.id);

    const images = parseList(p.image_urls);
    if (!images.length && p.image_url) images.push(p.image_url);

    setExistingImages(images);
    setSelectedFiles([]);

    const sizes = parseList(p.sizes);
    const colors = parseList(p.colors);
    const stockSizes = sizes.length ? sizes : ["Única"];
    const stockColors = colors.length ? colors : ["Único"];
    const currentStock: Record<string, string> = {};

    stockSizes.forEach(size => {
      stockColors.forEach(color => {
        const found = inventory.find(
          row => row.product_id === p.id && row.size === size && row.color === color
        );
        currentStock[stockKey(size, color)] = String(found?.quantity ?? 0);
      });
    });

    const details = getProductDetails(p.category, p.brand);
    const knownBrand = brands.includes(details.brand);

    setStockRows(currentStock);
    setForm({
      name: p.name,
      department: details.department,
      gender: details.gender === "Mujer" ? "Mujer" : "Hombre",
      category: details.category,
      brand: knownBrand ? details.brand : "Otras",
      otherBrand: knownBrand || details.brand === "Sin marca" ? "" : details.brand,
      price: String(p.price),
      cost_price: String(p.cost_price || 0),
      shipping_cost: String(p.shipping_cost || 0),
      image_url: images[0] || p.image_url || "",
      sizes: sizes.join(", "),
      colors: colors.join(", "),
      status: p.status,
      description: p.description || "",
    });

    setShowProductForm(true);
    setShowSaleForm(false);
    setShowExpenseForm(false);
    setNotice("Editando: " + p.name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changeStatus(id: string, status: string) {
    if (!supabase) return;

    const { error } = await supabase.from("products").update({ status }).eq("id", id);

    if (error) {
      setNotice("No se pudo cambiar la disponibilidad: " + error.message);
      return;
    }

    setNotice(status === "Agotado" ? "Producto marcado como agotado." : "Producto marcado como disponible.");
    await load();
  }

  async function del(id: string) {
    if (!supabase || !confirm("¿Eliminar este producto definitivamente?")) return;

    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) {
      setNotice("No se pudo eliminar: " + error.message);
      return;
    }

    setNotice("Producto eliminado.");
    await load();
  }

  function openSaleForm() {
    setSaleForm(emptySale);
    setShowSaleForm(true);
    setShowProductForm(false);
    setShowExpenseForm(false);
    setNotice("");
  }

  function updateSaleProduct(productId: string) {
    const product = items.find(p => p.id === productId);
    const firstStock = inventory.find(row => row.product_id === productId && row.quantity > 0);

    setSaleForm({
      ...emptySale,
      product_id: productId,
      size: firstStock?.size || "",
      color: firstStock?.color || "",
      sale_price: product ? String(product.price) : "",
      cost_price: product ? String(product.cost_price || 0) : "",
      shipping_cost: product ? String(product.shipping_cost || 0) : "0",
    });
  }

  async function registerSale(e: FormEvent) {
    e.preventDefault();
    if (!supabase || registeringSale) return;

    const quantity = Math.floor(Number(saleForm.quantity));
    const salePrice = Number(saleForm.sale_price);
    const costPrice = Number(saleForm.cost_price);
    const shippingCost = Number(saleForm.shipping_cost);

    if (!saleProduct) {
      setNotice("Selecciona un producto.");
      return;
    }

    if (!selectedSaleStock) {
      setNotice("No existe inventario para esa talla y color.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > selectedSaleStock.quantity) {
      setNotice(`Solo tienes ${selectedSaleStock.quantity} unidad(es) disponibles.`);
      return;
    }

    if (salePrice < 0 || costPrice < 0 || shippingCost < 0) {
      setNotice("Los valores no pueden ser negativos.");
      return;
    }

    setRegisteringSale(true);
    setNotice("");

    const remaining = selectedSaleStock.quantity - quantity;

    const { data: updatedStock, error: stockError } = await supabase
      .from("product_inventory")
      .update({ quantity: remaining })
      .eq("id", selectedSaleStock.id)
      .eq("quantity", selectedSaleStock.quantity)
      .select("id")
      .maybeSingle();

    if (stockError || !updatedStock) {
      setNotice(stockError?.message || "El inventario cambió. Actualiza e intenta de nuevo.");
      setRegisteringSale(false);
      await load();
      return;
    }

    const profit = salePrice * quantity - costPrice * quantity - shippingCost;

    const saleRow = {
      product_id: saleProduct.id,
      product_name: saleProduct.name,
      size: saleForm.size,
      color: saleForm.color,
      quantity,
      sale_price: salePrice,
      cost_price: costPrice,
      shipping_cost: shippingCost,
      profit,
      customer_name: saleForm.customer_name.trim() || null,
      customer_phone: saleForm.customer_phone.trim() || null,
    };

    const { error: saleError } = await supabase.from("sales").insert(saleRow);

    if (saleError) {
      await supabase
        .from("product_inventory")
        .update({ quantity: selectedSaleStock.quantity })
        .eq("id", selectedSaleStock.id)
        .eq("quantity", remaining);

      setNotice("No se pudo registrar la venta: " + saleError.message);
      setRegisteringSale(false);
      await load();
      return;
    }

    const otherStock = inventory.filter(
      row => row.product_id === saleProduct.id && row.id !== selectedSaleStock.id
    );

    const totalRemaining = otherStock.reduce((sum, row) => sum + Number(row.quantity || 0), 0) + remaining;

    if (totalRemaining === 0) {
      await supabase.from("products").update({ status: "Agotado" }).eq("id", saleProduct.id);
    }

    setShowSaleForm(false);
    setSaleForm(emptySale);
    await load();
    setNotice(`¡Venta registrada! Se descontaron ${quantity} unidad(es) de ${saleProduct.name}.`);
    setRegisteringSale(false);
  }

  function openExpenseForm() {
    setExpenseForm(emptyExpense);
    setShowExpenseForm(true);
    setShowProductForm(false);
    setShowSaleForm(false);
    setNotice("");
  }

  async function registerExpense(e: FormEvent) {
    e.preventDefault();
    if (!supabase || registeringExpense) return;

    const amount = Number(expenseForm.amount);

    if (!expenseForm.description.trim() || !Number.isFinite(amount) || amount <= 0) {
      setNotice("Escribe una descripción y un valor válido para el gasto.");
      return;
    }

    setRegisteringExpense(true);

    const { error } = await supabase.from("business_expenses").insert({
      description: expenseForm.description.trim(),
      amount,
      category: expenseForm.category,
    });

    if (error) {
      setNotice("No se pudo guardar el gasto: " + error.message);
      setRegisteringExpense(false);
      return;
    }

    setShowExpenseForm(false);
    setExpenseForm(emptyExpense);
    await load();
    setNotice("Gasto registrado correctamente.");
    setRegisteringExpense(false);
  }

  async function deleteExpense(id: string) {
    if (!supabase || !confirm("¿Eliminar este gasto?")) return;

    const { error } = await supabase.from("business_expenses").delete().eq("id", id);

    if (error) {
      setNotice("No se pudo eliminar el gasto: " + error.message);
      return;
    }

    await load();
    setNotice("Gasto eliminado.");
  }

  const account = session?.user;

  if (!session) {
    return (
      <main className="admin-page">
        <a className="back" href="/">← Volver a la tienda</a>

        <form className="login-card" onSubmit={login}>
          <p className="eyebrow">OFFI STORE / ADMIN</p>
          <h1>Panel privado<span>.</span></h1>
          <p className="muted">Ingresa con tu cuenta de administrador.</p>

          <label>
            Correo electrónico
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </label>

          <label>
            Contraseña
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </label>

          <button className="primary" type="submit">INGRESAR →</button>
          {notice && <p className="notice">{notice}</p>}
        </form>
      </main>
    );
  }

  const pageTitle = menu.find(item => item.id === section)?.title || "Administración";

  return (
    <main className="admin-page">
      <style jsx>{`
        .admin-layout {
          display: grid;
          grid-template-columns: 245px minmax(0, 1fr);
          gap: 24px;
          align-items: start;
        }
        .admin-sidebar {
          background: #171717;
          border: 1px solid #303030;
          border-radius: 16px;
          padding: 14px;
          position: sticky;
          top: 18px;
        }
        .side-button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 12px;
          margin: 4px 0;
          border: 1px solid transparent;
          border-radius: 10px;
          background: transparent;
          color: inherit;
          text-align: left;
          cursor: pointer;
        }
        .side-button.active {
          background: #292020;
          border-color: #8f2929;
          color: #fff;
        }
        .side-icon {
          width: 32px;
          height: 32px;
          display: grid;
          place-items: center;
          border-radius: 8px;
          background: #292929;
          font-size: 19px;
          flex-shrink: 0;
        }
        .side-button small {
          display: block;
          color: #aaa;
          margin-top: 3px;
          font-size: 11px;
        }
        .section-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }
        .section-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
          gap: 14px;
        }
        .menu-card {
          text-align: left;
          cursor: pointer;
          transition: .2s;
          width: 100%;
          color: inherit;
        }
        .menu-card:hover {
          border-color: #b52d2d;
          transform: translateY(-2px);
        }
        .menu-card .menu-symbol {
          font-size: 25px;
          color: #ed5555;
          margin-bottom: 12px;
        }
        .metric {
          font-size: 25px;
          font-weight: 800;
          margin: 7px 0 0;
          overflow-wrap: anywhere;
        }
        .detail-line {
          display: flex;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
        }
        .form-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .form-actions button {
          flex: 1;
          min-width: 140px;
        }
        @media(max-width: 850px) {
          .admin-layout { grid-template-columns: 1fr; }
          .admin-sidebar {
            position: static;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 4px;
          }
          .sidebar-brand { grid-column: 1 / -1; }
          .side-button { margin: 0; }
        }
        @media(max-width: 480px) {
          .admin-sidebar { grid-template-columns: 1fr 1fr; }
          .side-button { padding: 10px 7px; gap: 7px; }
          .side-button small { font-size: 10px; }
          .side-icon { width: 27px; height: 27px; }
        }
      `}</style>

      <header className="admin-head">
        <div>
          <p className="eyebrow">OFFI STORE</p>
          <h1>Administración<span>.</span></h1>
          <p className="muted">Gestiona tu negocio desde un solo lugar.</p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <a className="back" href="/">Ver tienda →</a>
          <button className="logout" onClick={() => supabase?.auth.signOut()}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="sidebar-brand" style={{ padding: "8px 10px 14px" }}>
            <p className="eyebrow">MENÚ PRINCIPAL</p>
            <b style={{ fontSize: 18 }}>OFFI STORE</b>
          </div>

          {menu.map(item => (
            <button
              key={item.id}
              className={`side-button ${section === item.id ? "active" : ""}`}
              onClick={() => goTo(item.id)}
            >
              <span className="side-icon">{item.icon}</span>
              <span>
                <b>{item.title}</b>
                <small>{item.subtitle}</small>
              </span>
            </button>
          ))}
        </aside>

        <div className="admin-content">
          <div className="section-head">
            <div>
              <p className="eyebrow">OFFI STORE / {pageTitle.toUpperCase()}</p>
              <h2>{pageTitle}</h2>
            </div>
            <button className="cancel" onClick={load} disabled={loading}>
              {loading ? "ACTUALIZANDO..." : "↻ ACTUALIZAR"}
            </button>
          </div>

          {notice && <p className="notice">{notice}</p>}

          {section === "inicio" && (
            <>
              <section className="section-grid">
                {[
                  { label: "Productos registrados", value: stats.total },
                  { label: "Disponibles", value: stats.available },
                  { label: "Bajo encargo", value: stats.ordered },
                  { label: "Agotados", value: stats.soldOut },
                  { label: "Unidades en inventario", value: stats.stock },
                  { label: "Unidades vendidas", value: stats.totalSales },
                  { label: "Dinero vendido", value: `$${money(stats.revenue)} COP` },
                  { label: "Ganancias de ventas", value: `$${money(stats.profit)} COP` },
                  { label: "Gastos registrados", value: `$${money(stats.totalExpenses)} COP` },
                  { label: "Resultado después de gastos", value: `$${money(stats.netProfit)} COP` },
                ].map(item => (
                  <article className="editor" key={item.label}>
                    <p className="muted">{item.label}</p>
                    <p className="metric">{item.value}</p>
                  </article>
                ))}
              </section>

              <h3 style={{ marginTop: 28, marginBottom: 14 }}>Accesos rápidos</h3>
              <section className="section-grid">
                {menu.filter(item => item.id !== "inicio").map(item => (
                  <button className="editor menu-card" key={item.id} onClick={() => goTo(item.id)}>
                    <div className="menu-symbol">{item.icon}</div>
                    <b>{item.title}</b>
                    <p className="muted">{item.subtitle}</p>
                    <small>ABRIR APARTADO →</small>
                  </button>
                ))}
              </section>

              <div className="form-actions" style={{ marginTop: 20 }}>
                <button className="primary" onClick={openNewProduct}>+ AGREGAR PRODUCTO</button>
                <button className="primary" onClick={openSaleForm}>+ REGISTRAR VENTA</button>
                <button className="cancel" onClick={openExpenseForm}>+ REGISTRAR GASTO</button>
              </div>
            </>
          )}

          {section === "productos" && !showProductForm && (
            <>
              <div className="form-actions" style={{ marginBottom: 18 }}>
                <button className="primary" onClick={openNewProduct}>+ AGREGAR PRODUCTO</button>
              </div>

              {items.map(p => {
                const totalStock = inventory
                  .filter(row => row.product_id === p.id)
                  .reduce((sum, row) => sum + Number(row.quantity || 0), 0);

                return (
                  <article className="inventory-item" key={p.id}>
                    <div>
                      <b>{p.name}</b>
                      <small>{formatProductCategory(p.category, p.brand)} · {p.status}</small>
                      <small>Precio: ${money(Number(p.price))} COP · Existencias: {totalStock}</small>
                    </div>
                    <div className="form-actions">
                      <button onClick={() => edit(p)}>Editar</button>
                      {p.status !== "Agotado" ? (
                        <button className="danger" onClick={() => changeStatus(p.id, "Agotado")}>Agotar</button>
                      ) : (
                        <button onClick={() => changeStatus(p.id, "Disponible")}>Disponible</button>
                      )}
                      <button className="danger" onClick={() => del(p.id)}>Eliminar</button>
                    </div>
                  </article>
                );
              })}

              {!items.length && <p className="muted">Todavía no hay productos registrados.</p>}
            </>
          )}

          {section === "inventario" && (
            <>
              <section className="section-grid" style={{ marginBottom: 18 }}>
                <article className="editor">
                  <p className="muted">Unidades disponibles</p>
                  <p className="metric">{stats.stock}</p>
                </article>
                <article className="editor">
                  <p className="muted">Productos agotados</p>
                  <p className="metric">{stats.soldOut}</p>
                </article>
              </section>

              {items.map(p => {
                const rows = inventory.filter(row => row.product_id === p.id);
                const total = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);

                return (
                  <article className="inventory-item" key={p.id}>
                    <div style={{ width: "100%" }}>
                      <div className="detail-line">
                        <b>{p.name}</b>
                        <b>{total} unidades</b>
                      </div>
                      <small>{formatProductCategory(p.category, p.brand)} · {p.status}</small>
                      {rows.map(row => (
                        <div className="detail-line" key={row.id} style={{ padding: "7px 0", borderBottom: "1px solid #333" }}>
                          <small>{row.size} · {row.color}</small>
                          <b>{row.quantity} disponibles</b>
                        </div>
                      ))}
                      {!rows.length && <small>No tiene existencias registradas.</small>}
                      <button style={{ marginTop: 10 }} onClick={() => edit(p)}>Editar existencias</button>
                    </div>
                  </article>
                );
              })}
            </>
          )}

          {section === "ventas" && (
            <>
              <section className="section-grid" style={{ marginBottom: 18 }}>
                <article className="editor">
                  <p className="muted">Unidades vendidas</p>
                  <p className="metric">{stats.totalSales}</p>
                </article>
                <article className="editor">
                  <p className="muted">Dinero vendido</p>
                  <p className="metric">${money(stats.revenue)}</p>
                </article>
              </section>

              <button className="primary" style={{ marginBottom: 18 }} onClick={openSaleForm}>
                + REGISTRAR VENTA
              </button>

              {sales.map(sale => (
                <article className="inventory-item" key={sale.id}>
                  <div>
                    <b>{sale.product_name}</b>
                    <small>Talla: {sale.size || "N/A"} · Color: {sale.color || "N/A"}</small>
                    <small>Cantidad: {sale.quantity} · Cliente: {sale.customer_name || "No indicado"}</small>
                    <small>Teléfono: {sale.customer_phone || "No indicado"}</small>
                    <small>{new Date(sale.sale_date).toLocaleString("es-CO")}</small>
                  </div>
                  <div>
                    <b>${money(Number(sale.sale_price) * Number(sale.quantity))} COP</b>
                    <small>Ganancia: ${money(Number(sale.profit))} COP</small>
                  </div>
                </article>
              ))}

              {!sales.length && <p className="muted">Todavía no has registrado ventas.</p>}
            </>
          )}

          {section === "ganancias" && (
            <>
              <section className="section-grid" style={{ marginBottom: 20 }}>
                <article className="editor">
                  <p className="muted">Ingresos por ventas</p>
                  <p className="metric">${money(stats.revenue)} COP</p>
                </article>
                <article className="editor">
                  <p className="muted">Ganancias de ventas</p>
                  <p className="metric">${money(stats.profit)} COP</p>
                </article>
                <article className="editor">
                  <p className="muted">Gastos del negocio</p>
                  <p className="metric">${money(stats.totalExpenses)} COP</p>
                </article>
                <article className="editor">
                  <p className="muted">Resultado después de gastos</p>
                  <p className="metric">${money(stats.netProfit)} COP</p>
                </article>
              </section>

              <h3>Detalle de ganancias por venta</h3>
              {sales.map(sale => (
                <article className="inventory-item" key={sale.id}>
                  <div>
                    <b>{sale.product_name}</b>
                    <small>{sale.size || "N/A"} · {sale.color || "N/A"} · {sale.quantity} unidad(es)</small>
                    <small>Venta: ${money(Number(sale.sale_price) * Number(sale.quantity))} COP</small>
                    <small>Compra: ${money(Number(sale.cost_price) * Number(sale.quantity))} COP</small>
                    <small>Envío: ${money(Number(sale.shipping_cost))} COP</small>
                    <small>{new Date(sale.sale_date).toLocaleDateString("es-CO")}</small>
                  </div>
                  <div>
                    <b>Ganancia</b>
                    <p className="metric">${money(Number(sale.profit))}</p>
                  </div>
                </article>
              ))}
              {!sales.length && <p className="muted">Todavía no hay ganancias registradas.</p>}
            </>
          )}

          {section === "gastos" && !showExpenseForm && (
            <>
              <section className="section-grid" style={{ marginBottom: 18 }}>
                <article className="editor">
                  <p className="muted">Total de gastos</p>
                  <p className="metric">${money(stats.totalExpenses)} COP</p>
                </article>
                <article className="editor">
                  <p className="muted">Gastos registrados</p>
                  <p className="metric">{expenses.length}</p>
                </article>
              </section>

              <button className="primary" style={{ marginBottom: 18 }} onClick={openExpenseForm}>
                + REGISTRAR GASTO
              </button>

              {expenses.map(expense => (
                <article className="inventory-item" key={expense.id}>
                  <div>
                    <b>{expense.description}</b>
                    <small>Categoría: {expense.category || "Otros"}</small>
                    <small>{new Date(expense.expense_date).toLocaleDateString("es-CO")}</small>
                  </div>
                  <div>
                    <b>${money(Number(expense.amount))} COP</b>
                    <button className="danger" onClick={() => deleteExpense(expense.id)}>Eliminar</button>
                  </div>
                </article>
              ))}

              {!expenses.length && <p className="muted">Todavía no has registrado gastos.</p>}
            </>
          )}

          {section === "configuracion" && (
            <section className="editor">
              <h3>Información de la cuenta</h3>
              <p><b>Correo:</b> {account.email || "No disponible"}</p>
              <p><b>ID de usuario:</b> {account.id}</p>
              <p>
                <b>Cuenta creada:</b>{" "}
                {account.created_at
                  ? new Date(account.created_at).toLocaleDateString("es-CO")
                  : "No disponible"}
              </p>

              <form onSubmit={updatePassword}>
                <h3>Cambiar contraseña</h3>
                <label>
                  Nueva contraseña
                  <input
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    required
                  />
                </label>
                <button className="primary" disabled={changingPassword}>
                  {changingPassword ? "ACTUALIZANDO..." : "CAMBIAR CONTRASEÑA"}
                </button>
              </form>
            </section>
          )}

          {showProductForm && (
            <section className="editor" style={{ marginTop: 20 }}>
              <h3>{editing ? "Editar producto" : "Agregar producto"}</h3>

              <form onSubmit={save}>
                <label>
                  Nombre del producto
                  <input
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </label>

                <label>
                  Sección principal
                  <select
                    value={form.department}
                    onChange={e => updateDepartment(e.target.value)}
                  >
                    {departments.map(x => (
                      <option key={x} value={x}>{x}</option>
                    ))}
                  </select>
                </label>

                {form.department !== "Accesorios" && (
                  <label>
                    Género
                    <select
                      value={form.gender}
                      onChange={e => setForm({ ...form, gender: e.target.value })}
                    >
                      {genders.map(x => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                )}

                <label>
                  Categoría del producto
                  <select
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                  >
                    {[...new Set([...availableTypes, form.category])].map(x => (
                      <option key={x} value={x}>{x}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Marca
                  <select
                    value={form.brand}
                    onChange={e => setForm({ ...form, brand: e.target.value })}
                  >
                    {brands.map(x => (
                      <option key={x} value={x}>{x}</option>
                    ))}
                  </select>
                </label>

                {form.brand === "Otras" && (
                  <label>
                    Escribe el nombre de la marca
                    <input
                      value={form.otherBrand}
                      onChange={e => setForm({ ...form, otherBrand: e.target.value })}
                      placeholder="Nombre de la marca"
                      required
                    />
                  </label>
                )}

                <label>
                  Precio de venta (COP)
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </label>

                <label>
                  Costo de compra por unidad (COP)
                  <input
                    type="number"
                    min="0"
                    value={form.cost_price}
                    onChange={e => setForm({ ...form, cost_price: e.target.value })}
                  />
                </label>

                <label>
                  Costo de envío por unidad (COP)
                  <input
                    type="number"
                    min="0"
                    value={form.shipping_cost}
                    onChange={e => setForm({ ...form, shipping_cost: e.target.value })}
                  />
                </label>

                <label>
                  Fotos del producto
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={e => {
                      const files = Array.from(e.target.files || []);
                      setSelectedFiles(current => [...current, ...files]);
                      e.target.value = "";
                    }}
                  />
                </label>

                {(existingImages.length > 0 || previewUrls.length > 0) && (
                  <div className="admin-photo-grid">
                    {[...existingImages, ...previewUrls].map((url, index) => (
                      <img key={`${url}-${index}`} src={url} alt={`Foto ${index + 1}`} />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="cancel"
                  onClick={() => {
                    setSelectedFiles([]);
                    setExistingImages([]);
                    setForm(current => ({ ...current, image_url: "" }));
                  }}
                >
                  Quitar fotos seleccionadas y existentes
                </button>

                <label>
                  URL de imagen (opcional)
                  <input
                    value={form.image_url}
                    onChange={e => setForm({ ...form, image_url: e.target.value })}
                    placeholder="https://..."
                  />
                </label>

                <label>
                  Tallas, separadas por coma
                  <input
                    value={form.sizes}
                    onChange={e => setForm({ ...form, sizes: e.target.value })}
                    placeholder="S, M, L, XL"
                  />
                </label>

                <label>
                  Colores, separados por coma
                  <input
                    value={form.colors}
                    onChange={e => setForm({ ...form, colors: e.target.value })}
                    placeholder="Negro, Blanco"
                  />
                </label>

                <div style={{ marginTop: 20 }}>
                  <h3>Existencias por talla y color</h3>
                  <p className="muted">Indica cuántas unidades tienes de cada combinación.</p>

                  {productSizes.length && productColors.length ? (
                    <div className="section-grid">
                      {productSizes.flatMap(size => productColors.map(color => {
                        const key = stockKey(size, color);
                        return (
                          <label className="editor" key={key} style={{ margin: 0 }}>
                            {size} · {color}
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={stockRows[key] ?? ""}
                              onChange={e => setStockRows(current => ({
                                ...current,
                                [key]: e.target.value,
                              }))}
                              placeholder="Cantidad"
                            />
                          </label>
                        );
                      }))}
                    </div>
                  ) : (
                    <p className="muted">Escribe primero las tallas y los colores.</p>
                  )}
                </div>

                <label style={{ marginTop: 18 }}>
                  Disponibilidad
                  <select
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}
                  >
                    <option>Disponible</option>
                    <option>Bajo encargo</option>
                    <option>Agotado</option>
                  </select>
                </label>

                <label>
                  Descripción
                  <textarea
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                  />
                </label>

                <div className="form-actions" style={{ marginTop: 14 }}>
                  <button className="primary" type="submit" disabled={saving}>
                    {saving ? "GUARDANDO..." : "GUARDAR PRODUCTO →"}
                  </button>
                  <button type="button" className="cancel" onClick={closeProductForm}>
                    CANCELAR
                  </button>
                </div>
              </form>
            </section>
          )}

          {showSaleForm && (
            <section className="editor" style={{ marginTop: 20 }}>
              <h3>Registrar venta</h3>
              <p className="muted">Registra aquí los pedidos que ya confirmaste con el cliente.</p>

              <form onSubmit={registerSale}>
                <label>
                  Producto
                  <select
                    value={saleForm.product_id}
                    onChange={e => updateSaleProduct(e.target.value)}
                    required
                  >
                    <option value="">Seleccionar producto</option>
                    {items.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </label>

                {saleForm.product_id && (
                  <>
                    <label>
                      Talla
                      <select
                        value={saleForm.size}
                        onChange={e => setSaleForm({
                          ...saleForm,
                          size: e.target.value,
                          color: "",
                        })}
                        required
                      >
                        <option value="">Seleccionar talla</option>
                        {[...new Set(saleVariants.map(row => row.size))].map(size => (
                          <option key={size}>{size}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Color
                      <select
                        value={saleForm.color}
                        onChange={e => setSaleForm({ ...saleForm, color: e.target.value })}
                        required
                      >
                        <option value="">Seleccionar color</option>
                        {saleVariants.filter(row => row.size === saleForm.size).map(row => (
                          <option key={row.id} value={row.color}>
                            {row.color} ({row.quantity} disponibles)
                          </option>
                        ))}
                      </select>
                    </label>

                    <p className="muted">Disponibles: {selectedSaleStock?.quantity ?? 0}</p>
                  </>
                )}

                <label>
                  Cantidad vendida
                  <input
                    type="number"
                    min="1"
                    max={selectedSaleStock?.quantity ?? 1}
                    step="1"
                    value={saleForm.quantity}
                    onChange={e => setSaleForm({ ...saleForm, quantity: e.target.value })}
                    required
                  />
                </label>

                <label>
                  Precio de venta por unidad (COP)
                  <input
                    type="number"
                    min="0"
                    value={saleForm.sale_price}
                    onChange={e => setSaleForm({ ...saleForm, sale_price: e.target.value })}
                    required
                  />
                </label>

                <label>
                  Costo de compra por unidad (COP)
                  <input
                    type="number"
                    min="0"
                    value={saleForm.cost_price}
                    onChange={e => setSaleForm({ ...saleForm, cost_price: e.target.value })}
                    required
                  />
                </label>

                <label>
                  Envío total de esta venta (COP)
                  <input
                    type="number"
                    min="0"
                    value={saleForm.shipping_cost}
                    onChange={e => setSaleForm({ ...saleForm, shipping_cost: e.target.value })}
                  />
                </label>

                <label>
                  Nombre del cliente (opcional)
                  <input
                    value={saleForm.customer_name}
                    onChange={e => setSaleForm({ ...saleForm, customer_name: e.target.value })}
                  />
                </label>

                <label>
                  Teléfono del cliente (opcional)
                  <input
                    value={saleForm.customer_phone}
                    onChange={e => setSaleForm({ ...saleForm, customer_phone: e.target.value })}
                  />
                </label>

                <article className="editor" style={{ marginTop: 16 }}>
                  <p>
                    Total de venta: <b>${money(Number(saleForm.sale_price || 0) * Number(saleForm.quantity || 0))} COP</b>
                  </p>
                  <p>
                    Ganancia estimada: <b>${money(
                      Number(saleForm.sale_price || 0) * Number(saleForm.quantity || 0) -
                      Number(saleForm.cost_price || 0) * Number(saleForm.quantity || 0) -
                      Number(saleForm.shipping_cost || 0)
                    )} COP</b>
                  </p>
                </article>

                <div className="form-actions" style={{ marginTop: 14 }}>
                  <button className="primary" type="submit" disabled={registeringSale || !selectedSaleStock}>
                    {registeringSale ? "REGISTRANDO..." : "CONFIRMAR VENTA"}
                  </button>
                  <button type="button" className="cancel" onClick={() => setShowSaleForm(false)}>
                    CANCELAR
                  </button>
                </div>
              </form>
            </section>
          )}

          {showExpenseForm && (
            <section className="editor" style={{ marginTop: 20 }}>
              <h3>Registrar gasto</h3>
              <form onSubmit={registerExpense}>
                <label>
                  Descripción del gasto
                  <input
                    value={expenseForm.description}
                    onChange={e => setExpenseForm({ ...expenseForm, description: e.target.value })}
                    placeholder="Ej. Envío de mercancía"
                    required
                  />
                </label>

                <label>
                  Valor del gasto (COP)
                  <input
                    type="number"
                    min="1"
                    value={expenseForm.amount}
                    onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    required
                  />
                </label>

                <label>
                  Categoría
                  <select
                    value={expenseForm.category}
                    onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  >
                    {["Envíos", "Compras", "Publicidad", "Empaques", "Servicios", "Otros"].map(category => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <div className="form-actions" style={{ marginTop: 14 }}>
                  <button className="primary" type="submit" disabled={registeringExpense}>
                    {registeringExpense ? "GUARDANDO..." : "GUARDAR GASTO"}
                  </button>
                  <button type="button" className="cancel" onClick={() => setShowExpenseForm(false)}>
                    CANCELAR
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
