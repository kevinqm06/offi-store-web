# Offi Store — tienda web + panel de administración

Primera versión de la tienda: catálogo público, filtros, pedido armado por WhatsApp y panel privado para administrar productos.

## Requisitos
- Node.js 20 o superior
- Una cuenta gratuita de Supabase
- Una cuenta de Vercel para publicar la web

## 1. Instalar
Descomprime el proyecto, abre una terminal en esta carpeta y ejecuta:

```bash
npm install
```

## 2. Crear la base de datos
1. Crea un proyecto en https://supabase.com.
2. Abre SQL Editor.
3. Copia y ejecuta `supabase/schema.sql`.
4. En Authentication > Users, crea el usuario que usarás para entrar al panel.

## 3. Configurar las variables
Copia `.env.example` como `.env.local` y reemplaza:
- `NEXT_PUBLIC_SUPABASE_URL`: Project URL de Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: publishable/anon key de Supabase.
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: número de WhatsApp con código de país, solo números. Colombia: 57 + número.

No pongas nunca la `service_role` key en variables `NEXT_PUBLIC_`.

## 4. Ejecutar
```bash
npm run dev
```
Abre http://localhost:3000. El panel está en http://localhost:3000/admin.

## 5. Publicar
Sube el proyecto a un repositorio privado o público de GitHub, impórtalo en https://vercel.com y configura allí las mismas variables de entorno. Luego despliega.

## Importante
- La tienda muestra productos de ejemplo hasta que conectes Supabase.
- Para subir fotos en esta primera versión, usa una URL pública de imagen. Una siguiente mejora puede integrar Supabase Storage para subir fotos desde el celular.
- Los pedidos se envían por WhatsApp; no se guardan en una bandeja interna ni se procesan pagos.
- Antes de abrir al público, crea tu usuario administrador y revisa las políticas de seguridad.
