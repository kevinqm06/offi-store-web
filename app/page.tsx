
import Link from "next/link";
import HomeNewProducts from "@/components/home-new-products";

const categories = [
  {
    name: "ROPA",
    subtitle: "Camisetas, jeans, bermudas y mucho más.",
    href: "/catalogo/ropa",
    number: "01",
  },
  {
    name: "CALZADO",
    subtitle: "Tenis, chanclas y sandalias.",
    href: "/catalogo/calzado",
    number: "02",
  },
  {
    name: "ACCESORIOS",
    subtitle: "Gorras, relojes, gafas y más.",
    href: "/catalogo/accesorios",
    number: "03",
  },
  {
    name: "VER TODOS",
    subtitle: "Explora toda nuestra colección.",
    href: "/catalogo/todos",
    number: "04",
  },
];

export default function HomePage() {
  return (
    <main className="offi-home">
      <section className="offi-home-hero">
        <div className="offi-home-brand">
          <img src="/logo-offi.png" alt="Offi Store" />
        </div>

        <p className="offi-home-eyebrow">
          FRESCOS DE PIES A CABEZA
        </p>

        <h1>
          FRESCOS
          <br />
          <span>X100PRE.</span>
        </h1>

        <p className="offi-home-description">
          No seguimos el flow. Tenemos el nuestro.
          <br />
          Productos originales y estilo para todos los días.
        </p>

        <a href="#catalogo" className="offi-home-button">
          EXPLORAR CATÁLOGO ↓
        </a>
      </section>

      <div className="offi-home-ticker">
        <div>
          OFFI STORE ✦ FRESCOS X100PRE ✦ 100% ORIGINAL ✦
          ENVÍOS A TODA COLOMBIA ✦ ENTREGA INMEDIATA EN CALI ✦
          OFFI STORE ✦
        </div>
      </div>

      <section id="catalogo" className="offi-home-categories">
        <div className="offi-home-section-heading">
          <div>
            <p className="offi-home-eyebrow">ENCUENTRA TU ESTILO</p>
            <h2>EXPLORA POR CATEGORÍA</h2>
          </div>

          <span>04 CATEGORÍAS</span>
        </div>

        <div className="offi-home-grid">
          {categories.map((category) => (
            <Link
              key={category.number}
              href={category.href}
              className="offi-home-category"
            >
              <span className="offi-home-number">
                {category.number}
              </span>

              <div>
                <h3>{category.name}</h3>
                <p>{category.subtitle}</p>
              </div>

              <span className="offi-home-arrow">↗</span>
            </Link>
          ))}
        </div>

        <Link
          href="/catalogo/filtros"
          className="offi-home-filter-link"
        >
          <span>☷</span>
          ¿BUSCAS ALGO ESPECÍFICO? EXPLORA LOS FILTROS
          <span>→</span>
        </Link>
      </section>

      <HomeNewProducts />

      <section className="offi-home-bottom">
        <p className="offi-home-eyebrow">COMPRA CON CONFIANZA</p>
        <h2>EL ESTILO ES TUYO.</h2>
        <p>Nosotros ponemos lo original.</p>

        <div className="offi-home-benefits">
          <div>
            <strong>100%</strong>
            <span>PRODUCTOS ORIGINALES</span>
          </div>

          <div>
            <strong>COLOMBIA</strong>
            <span>ENVÍOS NACIONALES</span>
          </div>

          <div>
            <strong>CALI</strong>
            <span>ENTREGA INMEDIATA</span>
          </div>

          <div>
            <strong>ENCARGO</strong>
            <span>PIEZAS BAJO PEDIDO</span>
          </div>
        </div>
      </section>

      <section className="offi-home-social">
        <p className="offi-home-eyebrow">SÍGUENOS</p>
        <h2>LA OFFI TAMBIÉN ESTÁ EN INSTAGRAM.</h2>
        <a
          href="https://www.instagram.com/offi.store0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          @OFFI.STORE0 ↗
        </a>
      </section>

      <footer className="offi-home-footer">
        <span>© {new Date().getFullYear()} OFFI STORE</span>
        <span>FRESCOS DE PIES A CABEZA.</span>
        <Link href="/admin">ADMINISTRACIÓN</Link>
      </footer>
    </main>
  );
}
