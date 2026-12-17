
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
  image_urls?: string[] | string | null;
  sizes: string[] | string | null;
  colors: string[] | string | null;
  status: string;
  description: string | null;
};

const empty = {
  name: "",
  category: "Camisetas",
  price: "",
  image_url: "",
  sizes: "S, M, L, XL",
  colors: "Negro",
  status: "Disponible",
  description: "",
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

export default function Admin() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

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

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setNotice("Error cargando inventario: " + error.message);
      return;
    }

    setItems((data || []) as Product[]);
  }

  useEffect(() => {
    if (session) load();
  }, [session]);

  async function login(e: FormEvent) {
    e.preventDefault();

    if (!supabase) {
      setNotice("Configura Supabase en .env.local primero.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setNotice(error?.message || "");
  }

  function clearImages() {
    setSelectedFiles([]);
    setExistingImages([]);
    setForm(current => ({ ...current, image_url: "" }));
  }

  async function save(e: FormEvent) {
    e.preventDefault();

    if (!supabase || saving) return;

    setSaving(true);
    setNotice("");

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

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      galleryUrls.push(data.publicUrl);
    }

    const row = {
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price) || 0,
      image_url: galleryUrls[0] || null,
      image_urls: galleryUrls,
      sizes: form.sizes.split(",").map(x => x.trim()).filter(Boolean),
      colors: form.colors.split(",").map(x => x.trim()).filter(Boolean),
      status: form.status,
      description: form.description.trim() || null,
    };

    const result = editing
      ? await supabase.from("products").update(row).eq("id", editing)
      : await supabase.from("products").insert(row);

    if (result.error) {
      setNotice("No se pudo guardar: " + result.error.message);
      setSaving(false);
      return;
    }

    setNotice(editing
      ? "Producto actualizado correctamente."
      : "Producto agregado correctamente.");

    setForm(empty);
    setEditing(null);
    setSelectedFiles([]);
    setExistingImages([]);

    await load();
    setSaving(false);
  }

  function edit(p: Product) {
    setEditing(p.id);

    const images = parseList(p.image_urls);
    if (!images.length && p.image_url) {
      images.push(p.image_url);
    }

    setExistingImages(images);
    setSelectedFiles([]);

    setForm({
      name: p.name,
      category: p.category,
      price: String(p.price),
      image_url: images[0] || p.image_url || "",
      sizes: parseList(p.sizes).join(", "),
      colors: parseList(p.colors).join(", "),
      status: p.status,
      description: p.description || "",
    });

    setNotice("Editando: " + p.name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changeStatus(id: string, status: string) {
    if (!supabase) return;

    const { error } = await supabase
      .from("products")
      .update({ status })
      .eq("id", id);

    if (error) {
      setNotice("No se pudo cambiar la disponibilidad: " + error.message);
      return;
    }

    setNotice(status === "Agotado"
      ? "Producto marcado como agotado."
      : "Producto marcado como disponible.");

    await load();
  }

  async function del(id: string) {
    if (!supabase || !confirm("¿Eliminar este producto definitivamente?")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setNotice("No se pudo eliminar: " + error.message);
      return;
    }

    setNotice("Producto eliminado.");
    await load();
  }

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
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </label>

          <button className="primary" type="submit">INGRESAR ↗</button>
          {notice && <p className="notice">{notice}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <header className="admin-head">
        <div>
          <p className="eyebrow">OFFI STORE</p>
          <h1>Administración<span>.</span></h1>
        </div>

        <div>
          <a className="back" href="/">Ver tienda ↗</a>
          <button className="logout" onClick={() => supabase?.auth.signOut()}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <section className="admin-grid">
        <form className="editor" onSubmit={save}>
          <h2>{editing ? "Editar producto" : "Agregar producto"}</h2>

          <label>
            Nombre
            <input
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>

          <label>
            Categoría
            <select
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
            >
              {["Camisetas", "Pantalonetas", "Sudaderas", "Gorras", "Calzado", "Accesorios", "Otros"].map(x => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </label>

          <label>
            Precio (COP)
            <input
              type="number"
              min="0"
              value={form.price}
              onChange={e => setForm({ ...form, price: e.target.value })}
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
                <img
                  key={`${url}-${index}`}
                  src={url}
                  alt={`Foto ${index + 1} del producto`}
                />
              ))}
            </div>
          )}

          {selectedFiles.length > 0 && (
            <p className="muted">
              {selectedFiles.length} foto(s) nueva(s) seleccionada(s).
            </p>
          )}

          <button
            type="button"
            className="cancel"
            onClick={clearImages}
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
            />
          </label>

          <label>
            Colores, separados por coma
            <input
              value={form.colors}
              onChange={e => setForm({ ...form, colors: e.target.value })}
            />
          </label>

          <label>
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

          <button className="primary" type="submit" disabled={saving}>
            {saving ? "GUARDANDO..." : "GUARDAR PRODUCTO ↗"}
          </button>

          {editing && (
            <button
              type="button"
              className="cancel"
              onClick={() => {
                setEditing(null);
                setForm(empty);
                setSelectedFiles([]);
                setExistingImages([]);
                setNotice("");
              }}
            >
              Cancelar edición
            </button>
          )}

          {notice && <p className="notice">{notice}</p>}
        </form>

        <section className="inventory">
          <h2>Inventario <span>{items.length}</span></h2>

          {items.map(p => (
            <article className="inventory-item" key={p.id}>
              <div>
                <b>{p.name}</b>
                <small>
                  {p.category} · {p.status} · {Number(p.price).toLocaleString("es-CO")} COP
                </small>
              </div>

              <div>
                <button onClick={() => edit(p)}>Editar</button>

                {p.status !== "Agotado" ? (
                  <button
                    className="danger"
                    onClick={() => changeStatus(p.id, "Agotado")}
                  >
                    Agotar
                  </button>
                ) : (
                  <button onClick={() => changeStatus(p.id, "Disponible")}>
                    Disponible
                  </button>
                )}

                <button className="danger" onClick={() => del(p.id)}>
                  Eliminar
                </button>
              </div>
            </article>
          ))}

          {!items.length && (
            <p className="muted">Todavía no hay productos registrados.</p>
          )}
        </section>
      </section>
    </main>
  );
}
