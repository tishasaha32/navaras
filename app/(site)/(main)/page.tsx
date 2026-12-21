import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { ArchImage, ArrowIcon, Divider, Highlight, Mandala } from "@/components/ui";
import AbhyasFeature from "@/components/AbhyasFeature";
import TalaFeature from "@/components/TalaFeature";
import { section } from "@/lib/content/pages";
import { getLive } from "@/lib/content/store";
import { SITE_NAME, SITE_URL, absolute, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Natyashastra Hub and Tala Metronome",
  description:
    "Learn the Natyashastra and the theory of Indian classical dance in simple words, and practise every Hindustani and Carnatic tala with a free metronome.",
  path: "/",
});

export default async function Home() {
  const doc = (await getLive()).pages.landing;
  const hero = section(doc, "hero");
  const hub = section(doc, "hub");
  const tala = section(doc, "tala");
  const abhyas = section(doc, "abhyas");
  const services = section(doc, "services");
  const footer = section(doc, "footer");
  const sameAs = [footer.text("ig"), footer.text("yt"), footer.text("fb")].filter(Boolean);
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            logo: absolute("/icon.png"),
            description: "The Natyashastra taught simply, a tala metronome for Indian classical dance, and dance classes, wedding choreography and costumes.",
            ...(sameAs.length ? { sameAs } : {}),
          },
          { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/`, inLanguage: "en" },
        ]}
      />
      {/* HERO */}
      {hero.visible && (
      <section className="hero-section hero--dark">
        <Mandala style={{ right: -300, top: -260, width: 760, height: 760 }} />
        <Mandala variant="light" reverse style={{ left: -380, bottom: -420, width: 700, height: 700, opacity: 0.2 }} />
        <div className="container split hero__split">
          <div className="stack hero__copy">
            <p className="hero__kicker">
              <span lang="hi" className="hero__kicker-dev">{hero.text("kicker")}</span>
            </p>
            <h1 className="display hero__title">
              <Highlight text={hero.text("heading")} />
            </h1>
            <Divider />
            <p className="lead hero__lead">{hero.text("text")}</p>
            <div className="btn-row" style={{ marginTop: 6 }}>
              {hero.text("b1") && (
                <Link href={hero.text("b1h") || "/natyashastra-hub"} className="btn btn--saffron hero__btn">
                  {hero.text("b1")}
                  <ArrowIcon />
                </Link>
              )}
              {hero.text("b2") && (
                <Link href={hero.text("b2h") || "/tala-metronome"} className="btn btn--outline hero__btn hero__btn--ghost">
                  {hero.text("b2")}
                </Link>
              )}
            </div>
            <ul className="hero__facts">
              {hero.list("facts").map((f, i) => (
                <li key={i}>
                  <strong>{f.num}</strong>
                  <span>{f.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="hero__visual">
            {hero.text("img") && (
              <ArchImage src={hero.text("img")} alt="A classical dancer in a red and gold costume, mid-pose, under a warm spotlight" dark priority />
            )}
            <Link href={hero.text("b1h") || "/natyashastra-hub"} className="hero-float hero-float--hub">
              <span lang="sa" className="hero-float__dev">{hero.text("hubDev")}</span>
              <strong>{hero.text("hubTitle")}</strong>
              <span>{hero.text("hubText")}</span>
            </Link>
            <Link href={hero.text("b2h") || "/tala-metronome"} className="hero-float hero-float--tala">
              <span lang="hi" className="hero-float__dev">{hero.text("talaDev")}</span>
              <strong>{hero.text("talaTitle")}</strong>
              <span className="hero-beats" aria-hidden="true">
                {Array.from({ length: 16 }, (_, i) => (
                  <i key={i} style={{ animationDelay: `${i * 0.25}s` }} data-sam={i % 4 === 0 ? "" : undefined} />
                ))}
              </span>
              <span>{hero.text("talaText")}</span>
            </Link>
          </div>
        </div>
      </section>
      )}

      {/* TĀLA METRONOME FEATURE */}
      {tala.visible && (
        <TalaFeature
          eyebrow={tala.text("eyebrow")}
          kicker={tala.text("kicker")}
          heading={tala.text("heading")}
          text={tala.text("text")}
          features={tala.list("features").filter((f) => f.title)}
          soon={tala.text("soon")}
          btn={tala.text("btn")}
          href={tala.text("btnh") || "/tala-metronome"}
        />
      )}

      {/* NATYASHASTRA HUB INTRO */}
      {hub.visible && (
      <section id="hub-intro" className="section section--maroon" style={{ paddingTop: "clamp(56px, 10vw, 120px)", paddingBottom: "clamp(56px, 10vw, 120px)" }}>
        <Mandala style={{ right: -340, top: -300, width: 680, height: 680 }} />
        <div className="container split" style={{ flexWrap: "wrap-reverse" }}>
          {hub.text("img") && (
            <div style={{ flex: "1 1 440px" }}>
              <ArchImage src={hub.text("img")} alt="An open book of dance drawings on a carved stand, between brass lamps" dark />
            </div>
          )}
          <div className="stack" style={{ flex: "1 1 540px" }}>
            <p style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 12 }}>
              <span lang="sa" className="dev" style={{ fontSize: 23, color: "var(--gold-soft)" }}>
                {hub.text("kicker")}
              </span>
              <span className="eyebrow" style={{ color: "var(--blush)" }}>
                {hub.text("eyebrow")}
              </span>
            </p>
            <h2 style={{ fontSize: "clamp(32px, 3.56vw, 45px)", lineHeight: 1.06, textWrap: "balance" }}>{hub.text("heading")}</h2>
            <Divider />
            <p className="lead" style={{ color: "var(--blush)" }}>
              {hub.text("text")}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {hub.list("chips").map((t, i) => (
                <span key={i} className="tag tag--dark">
                  {t.label}
                  <span lang="sa" style={{ fontFamily: "var(--font-display)", color: "var(--gold-soft)" }}>
                    {t.dev}
                  </span>
                </span>
              ))}
            </div>
            {hub.text("btn") && (
            <Link
              href={hub.text("btnh") || "/natyashastra-hub"}
              className="btn btn--saffron"
              style={{ alignSelf: "flex-start", marginTop: 8, minHeight: 58, padding: "0 34px", fontSize: 16 }}
            >
              {hub.text("btn")}
              <ArrowIcon />
            </Link>
            )}
          </div>
        </div>
      </section>
      )}

      {/* ABHYAS PRACTICE JOURNAL FEATURE */}
      {abhyas.visible && (
        <AbhyasFeature
          eyebrow={abhyas.text("eyebrow")}
          kicker={abhyas.text("kicker")}
          heading={abhyas.text("heading")}
          text={abhyas.text("text")}
          features={abhyas.list("features").filter((f) => f.title)}
          note={abhyas.text("note")}
          btn={abhyas.text("btn")}
          href={abhyas.text("btnh") || "/abhyas"}
        />
      )}

      {/* OTHER SERVICES: a small strip, so the Hub and the metronome stay the focus */}
      {services.visible && (
      <section id="services" className="section home-more">
        <div className="container home-more__inner">
          <div className="home-more__head">
            <p className="eyebrow">{services.text("eyebrow")}</p>
            <h2 className="home-more__title">{services.text("heading")}</h2>
          </div>
          <div className="home-more__list">
            {services.list("cards").map((s, i) => (
              <Link key={i} href={s.href || "/"} className="home-more__item">
                <span lang="hi" className="dev" style={{ fontSize: 17 }}>{s.dev}</span>
                <strong>{s.unit}</strong>
                <span className="muted">{s.desc}</span>
                {s.btn && <span className="home-more__go">{s.btn} →</span>}
              </Link>
            ))}
          </div>
        </div>
      </section>
      )}
    </>
  );
}
