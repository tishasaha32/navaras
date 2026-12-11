/**
 * Plain spellings for transliterated (IAST) words, as the site writes them: "tīntāl" → "teentaal",
 * "ṭhekā" → "theka", "Caturaśra" → "Chaturasra". Familiar names use their usual spelling; any other
 * word just loses its accents (ś and ṣ become "sh", ṛ becomes "ri").
 */
const CHOSEN: Record<string, string> = {
  tīntāl: "teentaal",
  tritāl: "tritaal",
  jhaptāl: "jhaptaal",
  ektāl: "ektaal",
  chautāl: "chautaal",
  dīpchandī: "deepchandi",
  dhāmār: "dhamaar",
  keharwā: "kaharva",
  dādrā: "dadra",
  tilwāḍā: "tilwada",
  kāla: "kaala",
  daśa: "dasa",
  caturaśra: "chaturasra",
  miśra: "misra",
  cāpu: "chapu",
  nāṭyaśāstra: "natyashastra",
  niḥśabda: "nishabda",
  dīṃ: "din",
};

const LETTERS: Record<string, string> = { ā: "a", ī: "i", ū: "u", ē: "e", ō: "o", ṭ: "t", ḍ: "d", ṇ: "n", ṅ: "n", ñ: "n", ṃ: "m", ḥ: "h", ś: "sh", ṣ: "sh", ṛ: "ri", ḷ: "l" };

const capitalised = (word: string) => word[0] !== word[0].toLowerCase();
const capitalise = (word: string) => word[0].toUpperCase() + word.slice(1);

function plainWord(word: string): string {
  const chosen = CHOSEN[word.toLowerCase()];
  if (chosen) return capitalised(word) ? capitalise(chosen) : chosen;
  return [...word]
    .map((ch) => {
      const plain = LETTERS[ch.toLowerCase()];
      if (plain === undefined) return ch;
      return ch === ch.toLowerCase() ? plain : capitalise(plain);
    })
    .join("");
}

/** The text with every accented Latin word in its plain spelling; other text is unchanged. */
export function plainText(text: string): string {
  return text.normalize("NFC").replace(/\p{Script=Latin}+/gu, (word) => (/[^\x00-\x7F]/.test(word) ? plainWord(word) : word));
}
