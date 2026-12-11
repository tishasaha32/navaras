/* A plain module (not "use client"), so server pages can read the list too. */

/** Tāla systems a metronome can be set to. Keep in step with the sanitiser's allow-list (lib/content/sanitize.ts). */
export const MUSIC_SYSTEMS = [
  { value: "hindustani", label: "Hindustani" },
  { value: "carnatic", label: "Carnatic" },
  // A plain click metronome, no tala: choose the beats in a bar.
  { value: "simple", label: "Simple" },
  { value: "kathakali", label: "Kathakali" },
  { value: "sattriya", label: "Sattriya" },
  { value: "manipuri", label: "Manipuri" },
  { value: "odissi", label: "Odissi" },
] as const;
export type MusicSystem = (typeof MUSIC_SYSTEMS)[number]["value"];
