import { useId, type CSSProperties } from "react";
import { Face, LotusBack, LotusDefs, REST, type Look, type Pose } from "@/components/Dancer";
import { Mandala } from "@/components/ui";
import type { MusicSystem } from "@/lib/content/music-systems";

type Soon = {
  name: string;
  dev: string;
  place: string;
  drum: string;
  cymbals: string;
  /** The drum's outline, in a 32 by 32 square. */
  drumIcon: string;
  pose: Partial<Pose>;
  look: Look;
};

const UPRIGHT = "M8 6V26M24 6V26M8 6A8 3 0 0 0 24 6A8 3 0 0 0 8 6ZM8 26A8 3 0 0 0 24 26M8 9L12 27L16 9.5L20 27L24 9";
const BARREL = "M7 11C12 7 20 7 25 11V21C20 25 12 25 7 21ZM7 11A2 5 0 0 0 7 21A2 5 0 0 0 7 11M25 11A2 5 0 0 1 25 21M8 11.5L14 23.7M14 8.3L20 23.7M20 8.4L25 19";
/** Sattriya's khol: one wide head, one small. */
const KHOL = "M7 9C13 6 19 9 26 13V20C19 23 13 26 7 23ZM7 9A2.4 7 0 0 0 7 23A2.4 7 0 0 0 7 9M26 13A1.6 3.5 0 0 1 26 20M8 9L13 24.4M13 7.6L19 22.8M19 9.8L25 20.3";
const CYMBALS = "M4 12C6 7 14 6 17 9L6 17C4 16 3.5 14 4 12ZM10 8L8.5 4M28 20C26 25 18 26 15 23L26 15C28 16 28.5 18 28 20ZM22 24L23.5 28";
const PLACE = "M16 28C10 20 7 16.5 7 12.5A9 9 0 0 1 25 12.5C25 16.5 22 20 16 28ZM16 16A3.5 3.5 0 1 0 16 9A3.5 3.5 0 0 0 16 16Z";

const around = (count: number, r: number, cx: number, cy: number, from = 0, to = 360) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((from + ((to - from) * i) / (to - from === 360 ? count : count - 1)) * Math.PI) / 180;
    return { x: Math.round(cx + r * Math.sin(a)), y: Math.round(cy - r * Math.cos(a)) };
  });

/** Kathakali's green hero: rice-paper frame, tall crown with its great disc. */
const KATHAKALI: Look = {
  skin: "#4d8b3f",
  shade: "#3d7433",
  costume: "#a3203a",
  lips: ["#c31d2b", "#dd2f3a"],
  jasmine: false,
  jhumkas: false,
  nath: false,
  tikka: false,
  back: (
    <g>
      <circle cx="540" cy="292" r="262" fill="#c9921f" />
      <circle cx="540" cy="292" r="240" fill="#8e2443" />
      <circle cx="540" cy="292" r="206" fill="#e0a93c" />
      <circle cx="540" cy="292" r="176" fill="#2f5a2c" />
      {around(30, 223, 540, 292).map((d) => (
        <circle key={`${d.x}${d.y}`} cx={d.x} cy={d.y} r="9" fill="#fff3d2" />
      ))}
    </g>
  ),
  crown: (
    <g>
      <path d="M404 322C404 236 470 214 486 150C496 104 520 84 540 58C560 84 584 104 594 150C610 214 676 236 676 322C630 294 450 294 404 322Z" fill="#d4a24c" stroke="#8c6420" strokeWidth="4" />
      <path d="M432 268Q540 232 648 268M474 196Q540 176 606 196M497 134Q540 122 583 134" fill="none" stroke="#a3203a" strokeWidth="15" />
      <circle cx="540" cy="58" r="15" fill="#fff3d2" />
      <circle cx="540" cy="238" r="17" fill="#2f5a2c" stroke="#fff3d2" strokeWidth="5" />
      <path d="M392 338C450 296 630 296 688 338L682 368C624 328 456 328 398 368Z" fill="#a3203a" />
      <path d="M396 352C454 310 626 310 684 352" fill="none" stroke="#fff3d2" strokeWidth="10" strokeLinecap="round" strokeDasharray="0.1 19" />
      <path d="M520 396Q540 350 560 396L540 424Z" fill="#fff3d2" stroke="#c31d2b" strokeWidth="4" />
    </g>
  ),
  over: (
    <g fill="none" strokeLinecap="round">
      <path d="M378 520C382 624 440 738 540 746C640 738 698 624 702 520" stroke="#fffbf3" strokeWidth="34" />
      <path d="M396 530C402 622 454 716 540 724C626 716 678 622 684 530" stroke="#c31d2b" strokeWidth="4" />
      <path d="M414 480L372 462M666 480L708 462" stroke="#120806" strokeWidth="13" />
      <circle cx="350" cy="470" r="34" fill="#d4a24c" stroke="#a3203a" strokeWidth="9" />
      <circle cx="730" cy="470" r="34" fill="#d4a24c" stroke="#a3203a" strokeWidth="9" />
    </g>
  ),
};

/** Odissi's silver, and the white pith flowers and spire of the tahiya. */
const ODISSI: Look = {
  costume: "#c0502a",
  metal: "#dfe0e2",
  jasmine: false,
  back: (
    <g>
      <path d="M540 20C552 62 566 84 566 128H514C514 84 528 62 540 20Z" fill="#fffbf3" stroke="#d9c39a" strokeWidth="3" />
      {around(15, 132, 540, 232, -112, 112).map((d, i) => (
        <ellipse key={d.x} cx={d.x} cy={d.y} rx="20" ry="52" transform={`rotate(${-112 + i * 16} ${d.x} ${d.y})`} fill="#fffbf3" stroke="#d9c39a" strokeWidth="3" />
      ))}
      <circle cx="540" cy="232" r="106" fill="#f0dcb6" stroke="#c9921f" strokeWidth="5" />
      {around(18, 88, 540, 232).map((d) => (
        <circle key={`${d.x}${d.y}`} cx={d.x} cy={d.y} r="9" fill="#fffbf3" stroke="#d9c39a" strokeWidth="2" />
      ))}
    </g>
  ),
  crown: (
    <g>
      <path d="M380 420C400 344 470 314 540 306C610 314 680 344 700 420" fill="none" stroke="#dfe0e2" strokeWidth="9" />
      <path d="M382 434C404 360 474 330 540 322C606 330 676 360 698 434" fill="none" stroke="#dfe0e2" strokeWidth="9" strokeLinecap="round" strokeDasharray="0.1 17" />
      {around(9, 30, 540, 412, 0, 360).map((d) => (
        <circle key={`${d.x}${d.y}`} cx={d.x} cy={d.y} r="3.5" fill="#fffbf3" />
      ))}
    </g>
  ),
  over: <path d="M404 412Q462 388 512 402M676 412Q618 388 568 402" fill="none" stroke="#fffbf3" strokeWidth="6" strokeLinecap="round" strokeDasharray="0.1 14" />,
};

/** Manipuri's Ras Lila: a pointed cap, and a fine white veil over it all. */
const MANIPURI: Look = {
  costume: "#8e2443",
  jasmine: false,
  back: <path d="M540 92C420 150 300 330 286 620C280 760 250 900 214 1000H866C830 900 800 760 794 620C780 330 660 150 540 92Z" fill="#fffbf3" opacity="0.6" />,
  crown: (
    <g>
      <path d="M420 322C440 236 506 208 522 120Q540 92 558 120C574 208 640 236 660 322C600 292 480 292 420 322Z" fill="#5e1a26" stroke="#d4a24c" strokeWidth="7" />
      <path d="M458 262Q540 234 622 262M500 200Q540 186 580 200" fill="none" stroke="#d4a24c" strokeWidth="9" />
      <path d="M412 338C466 300 614 300 668 338" fill="none" stroke="#fff3d2" strokeWidth="14" strokeLinecap="round" strokeDasharray="0.1 20" />
      <circle cx="540" cy="104" r="14" fill="#d4a24c" />
    </g>
  ),
  over: (
    <g>
      <path d="M540 92C420 150 300 330 286 620C280 760 250 900 214 1000H866C830 900 800 760 794 620C780 330 660 150 540 92Z" fill="#fffbf3" opacity="0.13" />
      <path d="M540 92C420 150 300 330 286 620C280 760 250 900 214 1000M540 92C660 150 780 330 794 620C800 760 830 900 866 1000" fill="none" stroke="#fffbf3" strokeWidth="9" strokeLinecap="round" strokeDasharray="0.1 20" />
    </g>
  ),
};

/** Sattriya's cream silk edged in red, a crown of white flowers, gold at the parting. */
const SATTRIYA: Look = {
  costume: "#f5e6ca",
  nath: false,
  back: (
    <g>
      {around(13, 128, 540, 280, -96, 96).map((d) => (
        <g key={d.x}>
          <circle cx={d.x} cy={d.y} r="29" fill="#fffbf3" stroke="#e3cfa6" strokeWidth="3" />
          <circle cx={d.x} cy={d.y} r="8" fill="#e89a2c" />
        </g>
      ))}
    </g>
  ),
  crown: (
    <g>
      <path d="M376 440C396 356 466 320 540 312C614 320 684 356 704 440" fill="none" stroke="#d4a24c" strokeWidth="10" />
      <path d="M540 322C566 346 566 380 540 396C514 380 514 346 540 322Z" fill="#d4a24c" stroke="#8c6420" strokeWidth="3" />
      <circle cx="540" cy="358" r="10" fill="#b3121f" />
      <circle cx="540" cy="412" r="16" fill="#b3121f" />
    </g>
  ),
};

const SOON: Partial<Record<MusicSystem, Soon>> = {
  kathakali: {
    name: "Kathakali", dev: "कथकली", place: "Kerala", drum: "Chenda", cymbals: "Ilathalam", drumIcon: UPRIGHT, look: KATHAKALI,
    pose: { lift: 0.9, wide: 13, mouth: 40, corner: -4 },
  },
  sattriya: {
    name: "Sattriya", dev: "सत्रीया", place: "Assam", drum: "Khol", cymbals: "Taal", drumIcon: KHOL, look: SATTRIYA,
    pose: { lift: 0.25, mouth: 46, corner: -9, dip: 5, blush: 0.6 },
  },
  manipuri: {
    name: "Manipuri", dev: "मणिपुरी", place: "Manipur", drum: "Pung", cymbals: "Kartal", drumIcon: BARREL, look: MANIPURI,
    pose: { lid: 0.42, lookY: 5, mouth: 42, corner: -6, dip: 4, blush: 0.4 },
  },
  odissi: {
    name: "Odissi", dev: "ओड़िसी", place: "Odisha", drum: "Mardala", cymbals: "Manjira", drumIcon: BARREL, look: ODISSI,
    pose: { lift: 0.3, lid: 0.12, lookX: 13, mouth: 45, corner: -8, dip: 5, blush: 0.5, tilt: 5 },
  },
};

/** A tradition whose talas are still to come: its dancer in a ring of beats, and what it is danced to. */
export default function TalaSoon({ system }: { system: MusicSystem }) {
  const id = `soon${useId().replace(/\W/g, "")}`;
  const soon = SOON[system];
  if (!soon) return null;
  const facts = [
    { icon: PLACE, label: "From", value: soon.place },
    { icon: soon.drumIcon, label: "Drum", value: soon.drum },
    { icon: CYMBALS, label: "Cymbals", value: soon.cymbals },
  ];
  return (
    <div className="tala-soon">
      <Mandala style={{ left: "50%", top: "50%", width: 900, height: 900, margin: "-450px 0 0 -450px", opacity: 0.14 }} />
      <svg viewBox="-262 -262 524 524" className="tala-soon__art" role="img" aria-label={`A ${soon.name} dancer`}>
        <LotusDefs id={id} />
        <LotusBack />
        <g className="tala-soon__beats">
          {around(16, 172, 0, 0).map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={i % 4 ? 6 : 10} style={{ "--i": i } as CSSProperties} />
          ))}
        </g>
        <circle r="146" fill="#5e1a26" />
        <circle r="143" fill="none" stroke="#c9921f" strokeWidth="2" />
        <circle r="136" fill={`url(#${id}glow)`} stroke="#ddb46a" strokeWidth="4" />
        {/* Inside the ring below, free to rise out of it above, for the crowns. */}
        <clipPath id={`${id}disc`}>
          <path d="M-134 0A134 134 0 0 0 134 0V-262H-134Z" />
        </clipPath>
        <g clipPath={`url(#${id}disc)`}>
          <g className="tala-soon__dancer">
            <g transform="translate(0 34) scale(0.4) translate(-540 -520)">
              <Face p={{ ...REST, ...soon.pose }} id={id} look={soon.look} />
            </g>
          </g>
        </g>
      </svg>
      <div className="tala-soon__text">
        <p lang="hi" className="dev">
          {soon.dev}
        </p>
        <p className="tala-soon__title">{soon.name} talas are coming soon</p>
        <ul>
          {facts.map((f) => (
            <li key={f.label}>
              <svg width="34" height="34" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={f.icon} />
              </svg>
              <span>{f.label}</span>
              <strong>{f.value}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
