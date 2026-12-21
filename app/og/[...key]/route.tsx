import { lessonText } from "@/lib/content/hub";
import { IMG as BUILTIN_IMAGES } from "@/lib/content/images-builtin";
import { getPublicHub } from "@/lib/content/store";
import { type Card, shareCard } from "@/lib/og";

/** The share card for each main page; chapters get theirs from the Hub below. */
const PAGES: Record<string, Card> = {
  home: {
    kicker: "Indian classical dance",
    title: "Learn the *Natyashastra*. Keep time in every *tala*.",
    text: "The theory of Indian classical dance in simple words, and a metronome with real tabla and mridangam.",
    pills: ["Natyashastra Hub", "Tala Metronome", "Free"],
    photo: BUILTIN_IMAGES.homeHero,
  },
  hub: {
    kicker: "Natyashastra Hub",
    title: "The theory of Indian *classical dance*, made simple",
    text: "Rasa, abhinaya, hasta mudras, tala and the classical dance forms of India, with quizzes.",
    pills: ["Free to read", "Quizzes"],
    photo: BUILTIN_IMAGES.homeHub,
  },
  tala: {
    kicker: "Tala Metronome",
    title: "Keep time in every *tala*",
    text: "Hindustani and Carnatic talas with real tabla and mridangam: see where to clap, count and wave.",
    pills: ["Teentaal", "Adi Talam", "35 Suladi talas"],
    photo: "tala",
  },
  abhyas: {
    kicker: "Abhyas · practice journal",
    title: "Note every *riyaz*. Watch your streak grow.",
    text: "A free practice diary for every dancer: what you practised each day, how it went and what to work on next.",
    pills: ["Every dance style", "Daily streak", "Free"],
    photo: BUILTIN_IMAGES.danceHero,
  },
  dance: {
    kicker: "Navaras Dance Company",
    title: "Classical dance, taught *live*, wherever you are",
    text: "Bharatanatyam, classical and semi-classical classes online for kids, teens and adults.",
    pills: ["Live online", "All ages"],
    photo: BUILTIN_IMAGES.danceHero,
  },
  weddings: {
    kicker: "Navaras Weddings",
    title: "Choreographed for your *sangeet*",
    text: "Wedding dances for couples and whole families, rehearsed online and performed together.",
    pills: ["Couples", "Families"],
    photo: BUILTIN_IMAGES.homeWeddings,
  },
  dresses: {
    kicker: "Navaras Dresses",
    title: "Classical dance *costumes* to rent or stitch",
    text: "Costumes and jewellery for stage, sangeet and arangetram, or stitched to measure.",
    pills: ["Rent", "Custom stitching"],
    photo: BUILTIN_IMAGES.homeDresses,
  },
};

/** At most about 120 characters, cut at a word. */
function short(text: string) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= 120 ? t : `${t.slice(0, 117).replace(/\s+\S*$/, "")}…`;
}

/** /og/home, /og/hub, … or /og/hub/{section}/{chapter}: the picture shown when that page is shared. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  if (key.length === 1 && PAGES[key[0]]) return shareCard(PAGES[key[0]]);
  if (key.length === 3 && key[0] === "hub") {
    const hub = await getPublicHub();
    const s = hub.sections.find((x) => x.slug === key[1]);
    const ci = s ? s.chapters.findIndex((c) => c.slug === key[2]) : -1;
    if (s && ci !== -1) {
      const c = s.chapters[ci];
      return shareCard({
        kicker: s.title,
        title: c.title,
        text: short(lessonText(c.body) || s.desc),
        pills: ["Natyashastra Hub", `Chapter ${ci + 1} of ${s.chapters.length}`, "Free"],
        photo: s.img || BUILTIN_IMAGES.homeHub,
      });
    }
    if (s) return shareCard({ ...PAGES.hub, kicker: "Natyashastra Hub", title: s.title, text: short(s.desc), photo: s.img || BUILTIN_IMAGES.homeHub });
  }
  return shareCard(PAGES.home);
}
