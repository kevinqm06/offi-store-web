 "use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Product={id:string;name:string;category:string;price:number;image_url:string|null;sizes:string[];colors:string[];status:string;description:string|null};
const empty={name:"",category:"Camisetas",price:"",image_url:"",sizes:"S, M, L, XL",colors:"Negro",status:"Disponible",description:""};

export default function Admin(){
  const [session,setSession]=useState<any>(null);
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [items,setItems]=useState<Product[]>([]); const [form,setForm]=useState(empty);
  const [editing,setEditing]=useState<string|null>(null); const [notice,setNotice]=useState("");
  useEffect(()=>{if(!supabase)return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>data.subscription.unsubscribe();},[]);
  async function load(){if(!supabase)return;const {data}=await supabase.from("products").select("*").order("created_at",{ascending:false});setItems((data||[]) as Product[]);}
  useEffect(()=>{if(session)load();},[session]);
  async function login(e:React.FormEvent){e.preventDefault();if(!supabase){setNotice("Configura Supabase en .env.local primero.");return;}const {error}=await supabase.auth.signInWithPassword({email,password});setNotice(error?.message||"");}
  async function save(e:React.FormEvent){e.preventDefault();if(!supabase)return;const row={name:form.name,category:form.category,price:Number(form.price)||0,image_url:form.image_url||null,sizes:form.sizes.split(",").map(x=>x.trim()).filter(Boolean),colors:form.colors.split(",").map(x=>x.trim()).filter(Boolean),status:form.status,description:form.description||null};const result=editing?await supabase.from("products").update(row).eq("id",editing):await supabase.from("products").insert(row);setNotice(result.error?.message||"Producto guardado.");setForm(empty);setEditing(null);load();}
  function edit(p:Product){setEditing(p.id);setForm({name:p.name,category:p.category,price:String(p.price),image_url:p.image_url||"",sizes:(p.sizes||[]).join(", "),colors:(p.colors||[]).join(", "),status:p.status,description:p.description||""});window.scrollTo({top:0,behavior:"smooth"});}
  async function del(id:string){if(!supabase||!confirm("¿Eliminar este producto?"))return;const {error}=await supabase.from("products").delete().eq("id",id);setNotice(error?.message||"Producto eliminado.");load();}
  if(!session)return <main className="admin-page"><a className="back" href="/">← Volver a la tienda</a><form className="login-card" onSubmit={login}><p className="eyebrow">OFFI STORE / ADMIN</p><h1>Panel privado<span>.</span></h1><p className="muted">Ingresa con tu cuenta de administrador.</p><label>Correo electrónico<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Contraseña<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="primary" type="submit">INGRESAR ↗</button>{notice&&<p className="notice">{notice}</p>}</form></main>;
  return <main className="admin-page"><header className="admin-head"><div><p className="eyebrow">OFFI STORE</p><h1>Administración<span>.</span></h1></div><div><a className="back" href="/">Ver tienda ↗</a> <button className="logout" onClick={()=>supabase?.auth.signOut()}>Cerrar sesión</button></div></header>
    <section className="admin-grid"><form className="editor" onSubmit={save}><h2>{editing?"Editar producto":"Agregar producto"}</h2>
      <label>Nombre<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label>
      <label>Categoría<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Camisetas","Pantalonetas","Sudaderas","Gorras","Calzado","Accesorios","Otros"].map(x=><option>{x}</option>)}</select></label>
      <label>Precio (COP)<input type="number" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label>
      <label>URL de imagen<input value={form.image_url} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://..."/></label>
      <label>Tallas, separadas por coma<input value={form.sizes} onChange={e=>setForm({...form,sizes:e.target.value})}/></label>
      <label>Colores, separados por coma<input value={form.colors} onChange={e=>setForm({...form,colors:e.target.value})}/></label>
      <label>Disponibilidad<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Disponible</option><option>Bajo encargo</option><option>Agotado</option></select></label>
      <label>Descripción<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      <button className="primary" type="submit">GUARDAR PRODUCTO ↗</button>{editing&&<button type="button" className="cancel" onClick={()=>{setEditing(null);setForm(empty)}}>Cancelar edición</button>}{notice&&<p className="notice">{notice}</p>}
    </form>
    <section className="inventory"><h2>Inventario <span>{items.length}</span></h2>{items.map(p=><article className="inventory-item" key={p.id}><div><b>{p.name}</b><small>{p.category} · {p.status} · {p.price.toLocaleString("es-CO")} COP</small></div><div><button onClick={()=>edit(p)}>Editar</button><button className="danger" onClick={()=>del(p.id)}>Eliminar</button></div></article>)}{!items.length&&<p className="muted">Todavía no hay productos registrados.</p>}</section></section>
  </main>;
}
