# Sounds for the tāla metronome

All from Freesound, all CC0 1.0 (public domain, no credit required).

- **Tabla** (`tabla/`, CC0, also used for the Odissi dharanas): from the "tabla bols" pack by mmiron: na (130421), tun (130416), ghe_2 (130405), ke (130413), te (130429), te_middlefinger (130415), re (130427). Dhā is nā + ghe and dhin is tun + ghe, played together.
- **Mridangam** (`mridangam/`, CC0): single strokes cut from ajaysm's solo recordings "Mridangam Jati" (194579), "Mridangam-Tishra" (176272) and "Mridangam-Khanda" (176276).

To rebuild them, use `scripts/make_drums.py`.
- **Thekas** (`theka/`): Navaras's own recordings of the thekas of all eleven Hindustani talas, recited aloud (Teentaal at vilambit, madhya and drut), each one cycle with its sam 0.05 s in (Teentaal madhya's at 0.09 s, after a grace stroke); components/theka.ts lists where each beat's syllable starts, so each can be played on its beat at natural speed. The Teentaal ones are cut just before the next cycle's dha. Played under Tatkar, along with the tabla, by `components/theka.ts`.
- **Sollukattu** (`sollu/`): Navaras's own recordings of the five jatis recited one syllable a beat (tisra, chaturasra, khanda, misra, sankirna); components/theka.ts lists where each syllable starts. A Chapu tala is its jati recited; a Suladi tala recites each Laghu from its jati, each Druta as chaturasra's ta ka and each Anudruta as its ta; a Gati recites its jati's sollu inside every beat, quickened to fit. Played over the mridangam under Sollukattu.
