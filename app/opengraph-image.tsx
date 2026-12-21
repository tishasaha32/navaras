import { ImageResponse } from "next/og";

export const alt = "Navaras: the Natyashastra Hub and a tala metronome for Indian classical dance";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture shown when a page is shared, unless the page has its own. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px 90px",
          background: "linear-gradient(160deg, #4a131d 0%, #5e1a26 55%, #7a2433 100%)",
          color: "#fffbf3",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, letterSpacing: 6, color: "#f0c878", textTransform: "uppercase" }}>Navaras</div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.08, marginTop: 24 }}>Learn the Natyashastra.</div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.08 }}>
          Keep time in every&nbsp;<span style={{ color: "#e89a2c" }}>tala</span>.
        </div>
        <div style={{ display: "flex", width: 220, height: 4, background: "#c9921f", marginTop: 40 }} />
        <div style={{ display: "flex", fontSize: 32, marginTop: 34, color: "#f3d9d6" }}>
          The theory of Indian classical dance, and a tala metronome with real tabla and mridangam.
        </div>
      </div>
    ),
    size,
  );
}
