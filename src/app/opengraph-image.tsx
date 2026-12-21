import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Datlas · Maîtriser le monde, en jouant avec ses chiffres";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MARQUE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><path fill="#a583ff" fill-rule="evenodd" d="M4 3.5h11.3C23.4 3.5 29 8.6 29 16s-5.6 12.5-13.7 12.5H4v-25ZM9 8v16h6.2C20.8 24 24 20.8 24 16s-3.2-8-8.8-8H9Z"/><path fill="#a583ff" d="M11 17h2.5v4H11zm4-3h2.5v7H15zm4-3h2.5v9H19z"/></svg>'
  );

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "0 96px",
          background: "linear-gradient(135deg, #0a0912 0%, #1b1240 60%, #3a1d8a 100%)",
          fontFamily: "system-ui, sans-serif",
          color: "#f5f3ff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* La marque, la même que l'icône de l'onglet (src/app/icon.svg). */}
          <img src={MARQUE} width={76} height={76} alt="" />
          <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: -2 }}>Datlas</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 84, fontWeight: 800, letterSpacing: -3, lineHeight: 1.02 }}>
          Maîtriser le monde, en jouant avec ses chiffres.
        </div>
        <div style={{ marginTop: 28, fontSize: 32, color: "#bdb8da" }}>
          PIB, dette, chômage, population : plus de 200 pays, sourcés.
        </div>
      </div>
    ),
    { ...size },
  );
}
