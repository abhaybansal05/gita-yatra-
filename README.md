# गीता यात्रा (Gita Yatra)

A browser game with 18 levels, one for each chapter of the Bhagavad Gita. The whole game can be played in English or Hindi.

**Play it: https://abhaybansal05.github.io/gita-yatra-/**

1. Each shloka appears with a short English meaning and a Hindi explanation.
2. The game reads the shloka aloud, then the English meaning, then the Hindi explanation.
3. Every shloka you hear lights a lamp on that level's tower. The next one opens when the reading ends, or after enough time to read it yourself.
4. After every three shlokas come ten questions about exactly those three. You always go on, whatever the score, and eight right answers win a lotus. Each three has its own lotus in the row of lamps: tap it to try its questions again. The questions can be turned off in Settings.
5. When all the lamps are lit, the quiz opens: fifteen questions, eight correct answers to pass. All fifteen are always asked, and the score is shown only after the last one.
6. If you do not pass, a pop-up asks you to read again carefully, in Srila Prabhupada's own recorded voice. Then the chapter starts again from its first shloka. A level you have already passed stays complete.
7. Passing opens the next level on the map and earns stars: one for 8, two for 11, three for 14 or 15. Passing level 18 gives you a certificate.

All 700 shlokas are included.

## The quizzes

You can switch between English and Hindi in the middle of a question. The same kind of task never comes twice in a row. The game has 1,016 written questions, each in both languages. The others are made from the shlokas themselves, so they change on every try.

**Ten questions after every three shlokas.** Each of the three shlokas gets at least two questions. One was written for that shloka (657 in all). The others ask you to match the shloka with its meaning, fill a gap, put the words in order, complete the shloka, or remember which teaching you heard, which came first and which comes next. If you leave half way, the quiz is waiting when you come back.

**The quiz of a chapter.** Questions climb through three stages: easy, medium and hard. Five right answers open the next stage, so a perfect quiz is five of each. After a wrong answer the next question stays at the same difficulty. Its 250 easy and 109 hard written questions are not used in the short quizzes.

| Stage | Kinds |
| --- | --- |
| Easy | Choose the answer, right or wrong, who is speaking, two meanings for one shloka |
| Medium | Shloka to meaning, meaning to shloka, missing word, put the words in order |
| Hard | Four nearly identical answers, complete the shloka, four closely related meanings, lookalike words, what comes next |

## Play

Open `index.html` in a browser. There is nothing to install or build.

Online, the game keeps a copy of itself after the first visit, so it also opens without the internet. Use "Install app" or "Add to Home Screen" in the browser's menu to keep it on a phone or computer.

Narration uses the voices in your browser and device. The Sanskrit is read by a Hindi voice, because browsers rarely have a Sanskrit one. If there is no Hindi voice, that text is shown and paced without sound. You can choose voices in Settings, and also the language, the text size and the reading speed.

The share button sends a shloka with its meaning, or your result, through the phone's own share menu. On a computer it copies the text.

| Key | Action |
| --- | --- |
| Space | Listen or pause |
| Left, Right | Previous or next shloka |
| 1 to 4 | Answer a question |

To look at every level without playing through, add `?unlock=all` to the address. Progress is not saved in that mode.

## Put it online

GitHub Pages serves the `gh-pages` branch. Before publishing a change, raise the version number in `index.html` (`?v=5`) and in `sw.js` (`gita-yatra-5`), so that nobody gets a mix of old and new files. A test checks that the two match. Then:

```
git push origin main
git push origin main:gh-pages
```

## Files

- `data/`: chapter names and, for each level, the shlokas, meanings and questions
- `js/core.js`: the rules (unlocking, stars, lotuses, progress, roman letters)
- `js/words.js`: every text on the screens, in English and Hindi. A test checks that both languages are complete.
- `js/quiz.js`: the kinds of question, the short quiz and the quiz of a chapter
- `js/app.js`: screens and navigation; `js/scene.js`: artwork; `js/speech.js`: narration; `js/sound.js`: sound effects
- `sw.js` and `manifest.webmanifest`: offline play and installing. A new file must be added to the list in `sw.js`; a test checks this.
- `assets/share.jpg`: the picture that WhatsApp and other apps show with the link
- `tests/`: run with `npm test` (Node 20 or later)

## Sources and credits

- Shloka numbers, grouping and interpretation follow *Bhagavad-gita As It Is* by His Divine Grace A.C. Bhaktivedanta Swami Prabhupada, read on [Vedabase](https://vedabase.io/en/library/bg/). The game can show Vedabase's own page beside each shloka, so the exact translation is always read from the source.
- The English meanings and Hindi explanations are summaries written for this game. They are **not** Prabhupada's translation, which is copyright of the Bhaktivedanta Book Trust.
- The Sanskrit text is in the public domain. It started from the [gita/gita](https://github.com/gita/gita) dataset (Unlicense) and was corrected to match the As It Is readings.
- The pop-up after a quiz that is not passed plays 20 seconds of Srila Prabhupada's lecture in New York, February 1966, from [Vanipedia's YouTube channel](https://vanipedia.org/wiki/Prabhupada_1079_-_Bhagavad-gita_is_a_Transcendental_Literature_Which_One_Should_Read_Very_Carefully). The recording is copyright of the Bhaktivedanta Book Trust. It is not stored in this project, and his voice is never imitated.
- Fonts: Tiro Devanagari Sanskrit and Anek Devanagari, under the SIL Open Font License (see `assets/fonts`).

This is an independent study project. It is not connected with the Bhaktivedanta Book Trust, Vedabase or Vanipedia.
