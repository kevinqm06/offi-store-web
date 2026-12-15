-- Ejecuta este archivo en Supabase > SQL Editor.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Otros',
  price integer not null default 0 check (price >= 0),
  image_url text,
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  status text not null default 'Disponible'
    check (status in ('Disponible','Bajo encargo','Agotado')),
  description text,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

-- Lectura pública del catálogo.
create policy "Public can read products"
on public.products for select
to anon, authenticated
using (true);

-- Solo usuarios autenticados pueden modificar productos.
create policy "Authenticated users can insert products"
on public.products for insert
to authenticated
with check (true);

create policy "Authenticated users can update products"
on public.products for update
to authenticated
using (true)
with check (true);

create policy "Authenticated users can delete products"
on public.products for delete
to authenticated
using (true);
