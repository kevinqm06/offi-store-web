
import Link from "next/link";

type Props = {
  department: "ropa" | "calzado";
};

export default function CatalogGenderSelector({ department }: Props) {
  const title = department === "ropa" ? "ROPA" : "CALZADO";

  return (
    <main
      style={{
        minHeight: "75vh",
        background: "#101010",
        color: "#fff",
        padding: "55px 20px",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <Link
          href="/"
          style={{
            color: "#aaa",
            textDecoration: "none",
            fontSize: "13px",
          }}
        >
          ← VOLVER AL INICIO
        </Link>

        <div style={{ textAlign: "center", margin: "65px 0 45px" }}>
          <p
            style={{
              color: "#d52d25",
              fontWeight: 800,
              letterSpacing: "4px",
              fontSize: "12px",
            }}
          >
            OFFI STORE — FRESCOS X100PRE
          </p>

          <h1
            style={{
              fontSize: "clamp(42px, 8vw, 76px)",
              fontWeight: 900,
              margin: "12px 0",
            }}
          >
            {title}
          </h1>

          <p style={{ color: "#aaa", fontSize: "15px" }}>
            Selecciona el género para descubrir los productos.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: "18px",
            maxWidth: "700px",
            margin: "0 auto",
          }}
        >
          {["Hombre", "Mujer"].map((gender) => (
            <Link
              key={gender}
              href={`/catalogo/${department}/${gender.toLowerCase()}`}
              style={{
                minHeight: "190px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#202020",
                border: "1px solid #383838",
                borderRadius: "12px",
                color: "#fff",
                textDecoration: "none",
                fontSize: "30px",
                fontWeight: 900,
                transition: "0.2s",
              }}
            >
              {gender.toUpperCase()} →
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
