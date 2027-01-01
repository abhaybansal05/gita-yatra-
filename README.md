# गीता यात्रा (Gita Yatra)

A browser game with 18 levels, one for each chapter of the Bhagavad Gita.

1. Each shloka appears with a short English meaning and a Hindi explanation.
2. The game reads the shloka aloud, then the English meaning, then the Hindi explanation.
3. Every shloka you hear lights a lamp on that level's tower.
4. When all the lamps are lit, the quiz opens: ten questions, seven correct answers to pass.
5. Passing opens the next level on the map and earns one to three stars. Passing level 18 gives you a certificate.

All 700 shlokas are included, with 250 written quiz questions plus "What does this shloka say?" questions made from the verses.

## Play

Open `index.html` in a browser. There is nothing to install or build.

Narration uses the voices in your browser and device. The Sanskrit is read by a Hindi voice, because browsers rarely have a Sanskrit one. If there is no Hindi voice, that text is shown and paced without sound. You can choose voices in Settings.

| Key | Action |
| --- | --- |
| Space | Listen or pause |
| Left, Right | Previous or next shloka |
| 1 to 4 | Answer a quiz question |

To look at every level without playing through, add `?unlock=all` to the address. Progress is not saved in that mode.

## Put it online

In the GitHub repository, open Settings, then Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`. On a free GitHub account the repository must be public for this.

## Files

- `data/`: chapter names and, for each level, the shlokas, meanings and questions
- `js/core.js`: the rules (unlocking, quizzes, progress, roman letters)
- `js/app.js`: screens and navigation; `js/scene.js`: artwork; `js/speech.js`: narration; `js/sound.js`: sound effects
- `tests/`: run with `npm test` (Node 20 or later)

## Sources and credits

- Shloka numbers, grouping and interpretation follow *Bhagavad-gita As It Is* by His Divine Grace A.C. Bhaktivedanta Swami Prabhupada, read on [Vedabase](https://vedabase.io/en/library/bg/). The game can show Vedabase's own page beside each shloka, so the exact translation is always read from the source.
- The English meanings and Hindi explanations are summaries written for this game. They are **not** Prabhupada's translation, which is copyright of the Bhaktivedanta Book Trust.
- The Sanskrit text is in the public domain. It started from the [gita/gita](https://github.com/gita/gita) dataset (Unlicense) and was corrected to match the As It Is readings.
- Fonts: Tiro Devanagari Sanskrit and Anek Devanagari, under the SIL Open Font License (see `assets/fonts`).

This is an independent study project. It is not connected with the Bhaktivedanta Book Trust or Vedabase.
