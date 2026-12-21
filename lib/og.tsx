import { ImageResponse } from "next/og";
import { SITE_URL } from "./seo";

/**
 * The picture shown when a link to the site is shared (WhatsApp, Facebook, X, LinkedIn…): 1200 × 630,
 * maroon like the site's heroes, with the logo, a headline and a photo in the site's arch.
 */
export const OG_SIZE = { width: 1200, height: 630 };

const C = {
  ivory: "#fffbf3",
  blush: "#f3d9d6",
  gold: "#c9921f",
  goldSoft: "#f0c878",
  saffron: "#e89a2c",
  maroon: "#5e1a26",
  deep: "#3d0f19",
};

export type Card = {
  /** Small line above the headline, in gold capitals. */
  kicker: string;
  /** The headline. Words wrapped in *stars* are shown in saffron. */
  title: string;
  /** A sentence under the headline. */
  text?: string;
  /** Short labels along the foot. */
  pills?: string[];
  /** A site picture (/images/… or /uploads/…) for the arch, or "tala" for a drawn tala wheel. */
  photo?: string;
};

/** Fetches a file and returns it as a data URL, or null if it can't be had. */
async function dataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { Accept: "image/png,image/jpeg,image/svg+xml" } });
    if (!res.ok) return null;
    const type = res.headers.get("content-type")?.split(";")[0] ?? "image/png";
    if (!/^image\/(png|jpeg|svg\+xml)$/.test(type)) return null;
    const b64 = Buffer.from(await res.arrayBuffer()).toString("base64");
    return `data:${type};base64,${b64}`;
  } catch {
    return null;
  }
}

/** A site picture through the image optimiser, at a size that suits the card (PNG or JPEG, which the renderer reads). */
const optimised = (path: string, w: number) => dataUrl(`${SITE_URL}/_next/image?url=${encodeURIComponent(path)}&w=${w}&q=80`);

/** The site's fonts, cut down to the characters on this card. Falls back to the built-in font if they can't be fetched. */
async function font(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`)
    ).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    return await (await fetch(src)).arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * Splits "Keep time in every *tala*." into words, each made of plain and highlighted pieces, so a line
 * only ever breaks between words (never between "tala" and its full stop).
 */
function words(title: string) {
  const pieces = title.split(/(\*[^*]+\*)/).filter(Boolean).map((t) => (t.startsWith("*") ? { hi: true, t: t.slice(1, -1) } : { hi: false, t }));
  const out: { hi: boolean; t: string }[][] = [[]];
  for (const p of pieces) {
    p.t.split(/(\s+)/).forEach((bit) => {
      if (!bit) return;
      if (/^\s+$/.test(bit)) return void out.push([]);
      const word = out[out.length - 1];
      const prev = word[word.length - 1];
      // Punctuation straight after a highlighted word joins it, so the two are drawn as one piece with no gap.
      if (prev && prev.hi && !p.hi && /^[.,!?;:]+$/.test(bit)) prev.t += bit;
      else word.push({ hi: p.hi, t: bit });
    });
  }
  return out.filter((w) => w.length);
}

/** A tala wheel: 16 beats round a circle, the claps in gold and the wave hollow, like the metronome. */
function TalaWheel() {
  const beats = Array.from({ length: 16 }, (_, i) => i);
  const R = 170;
  return (
    <div style={{ position: "relative", width: 420, height: 420, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", left: 40, top: 40, width: 340, height: 340, borderRadius: 999, border: `2px solid rgba(240,200,120,0.35)` }} />
      {beats.map((i) => {
        const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const x = 210 + R * Math.cos(a) - 22;
        const y = 210 + R * Math.sin(a) - 22;
        const sam = i === 0;
        const clap = i === 0 || i === 4 || i === 12;
        const wave = i === 8;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 44,
              height: 44,
              borderRadius: 999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 700,
              background: sam ? C.saffron : clap ? C.goldSoft : wave ? "transparent" : "rgba(255,251,243,0.12)",
              border: wave ? `3px solid ${C.goldSoft}` : `2px solid rgba(240,200,120,0.5)`,
              color: clap ? C.deep : C.ivory,
            }}
          >
            {sam ? "X" : wave ? "0" : String(i + 1)}
          </div>
        );
      })}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ fontFamily: "Eczar", fontSize: 54, color: C.goldSoft }}>तीनताल</div>
        <div style={{ fontSize: 22, color: C.blush }}>Teentaal · 16 matras</div>
      </div>
    </div>
  );
}

/** Draws one share card. */
export async function shareCard(card: Card): Promise<ImageResponse> {
  const { title, text, pills = [], photo } = card;
  // Capitals are made here, not with CSS, so the trimmed-down fonts hold the right letters.
  const kicker = card.kicker.toUpperCase();
  const all = `Navaras navaras.in ${kicker} ${title} ${text ?? ""} ${pills.join(" ")} तीनताल Teentaal · 16 matras X 0 0123456789`;
  const [display, body, bodyBold, logo, mandala, picture] = await Promise.all([
    font("Eczar", 700, all),
    font("Mukta", 500, all),
    font("Mukta", 700, all),
    optimised("/images/logo.png", 128),
    dataUrl(`${SITE_URL}/images/mandala-gold.svg`),
    photo && photo !== "tala" ? optimised(photo, 640) : Promise.resolve(null),
  ]);
  const fonts = [
    display && { name: "Eczar", data: display, weight: 700 as const, style: "normal" as const },
    body && { name: "Mukta", data: body, weight: 500 as const, style: "normal" as const },
    bodyBold && { name: "Mukta", data: bodyBold, weight: 700 as const, style: "normal" as const },
  ].filter((f) => !!f);

  const long = title.replace(/\*/g, "").length;
  const titleSize = long > 60 ? 52 : long > 40 ? 60 : 68;
  const hasArt = !!picture || photo === "tala";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `radial-gradient(circle at 78% 40%, rgba(232,154,44,0.22), rgba(232,154,44,0) 45%), linear-gradient(150deg, ${C.deep} 0%, ${C.maroon} 55%, #7a2433 100%)`,
          color: C.ivory,
          fontFamily: "Mukta",
        }}
      >
        {/* A faint mandala behind the art, as on the site's dark heroes. */}
        {mandala && <img alt="" src={mandala} width={760} height={760} style={{ position: "absolute", right: -190, top: -65, opacity: 0.13 }} />}
        {/* Gold rule along the top, like the toran on the site. */}
        <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 10, background: `linear-gradient(90deg, ${C.gold}, ${C.goldSoft}, ${C.gold})` }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: hasArt ? 720 : 1040, padding: "54px 0 48px 70px" }}>
          {/* Logo and name */}
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 78, height: 78, borderRadius: 999, background: C.ivory, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 0 3px ${C.gold}` }}>
              {logo && <img alt="" src={logo} width={60} height={60} />}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontFamily: "Eczar", fontSize: 40, fontWeight: 700, lineHeight: 1 }}>Navaras</div>
              <div style={{ fontSize: 20, color: C.goldSoft, letterSpacing: 1 }}>navaras.in</div>
            </div>
          </div>

          {/* Headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: 3, color: C.goldSoft }}>{kicker}</div>
            <div style={{ display: "flex", flexWrap: "wrap", columnGap: titleSize * 0.26, fontFamily: "Eczar", fontSize: titleSize, fontWeight: 700, lineHeight: 1.08 }}>
              {words(title).map((w, i) => (
                <div key={i} style={{ display: "flex" }}>
                  {w.map((r, j) => (
                    <span key={j} style={{ color: r.hi ? C.saffron : C.ivory }}>
                      {r.t}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            {text && <div style={{ fontSize: 26, lineHeight: 1.35, color: C.blush, maxWidth: 620 }}>{text}</div>}
          </div>

          {/* Foot */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {pills.map((p) => (
              <div key={p} style={{ display: "flex", padding: "8px 20px", borderRadius: 999, border: `2px solid ${C.goldSoft}`, color: C.goldSoft, fontSize: 21, fontWeight: 700 }}>
                {p}
              </div>
            ))}
          </div>
        </div>

        {/* The art: a photo in the site's arch, or the tala wheel. */}
        {picture && (
          <div style={{ position: "absolute", right: 70, top: 58, display: "flex", padding: 10, borderRadius: "200px 200px 28px 28px", border: `2px solid ${C.goldSoft}` }}>
            <img
              alt=""
              src={picture}
              width={360}
              height={494}
              style={{ objectFit: "cover", borderRadius: "190px 190px 20px 20px", border: `4px solid ${C.gold}` }}
            />
          </div>
        )}
        {photo === "tala" && (
          <div style={{ position: "absolute", right: 50, top: 105, display: "flex" }}>
            <TalaWheel />
          </div>
        )}
      </div>
    ),
    {
      ...OG_SIZE,
      fonts,
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
