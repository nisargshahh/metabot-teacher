# Metabot Teacher

An offline learning app for your phone. No accounts, no AI calls, no tracking. Plain HTML, CSS and JavaScript with nothing to install or build.

Courses so far: **How LLMs work**, **Quantum computing**, **Music theory**, **GPU programming** (CUDA, HIP, OpenCL, MPI and OpenMP), **Maths for ML** (from sets and vectors to SVMs and attention) and **CUET PG Social Work** (HUQP21, all nine units, with past questions and a timed mock).

The GPU course follows the topics of *Programming Massively Parallel Processors*, 4th edition, by Wen-mei Hwu, David Kirk and Izzat El Hajj (Morgan Kaufmann, 2022). The explanations, drawings and code were written for this app, and lessons based on the book cite the matching chapter and pages. The rest cite official documentation.

The CUET course follows NTA's 2027 syllabus for HUQP21. Its 380 past questions (2022 to 2026) are reworded, and some wrong options are new. The 2024 answers follow NTA's final key; the other years are worked answers. They live in `courses/cuet/q*.js`, one array per question: number, unit, question, options with the right one first, explanation. This app is not connected with NTA.

Everything works offline except the source links at the end of each lesson, which open websites.

## Put it on your phone (once)

The Vercel project is linked to this repository, so every push to `main` goes live by itself.

1. Open the site's `vercel.app` address on your phone.
   - Android (Chrome): menu > **Add to Home screen** > **Install**
   - iPhone (Safari): Share > **Add to Home Screen**
2. Open it from the home screen once while online. When Settings says "ready offline", you're done.

Stick to one address: progress and offline storage belong to the address you installed from.

## Add chapters later

1. Add a chapter file such as `courses/llm/8-something.js`, and list it in `courses/index.json`. A new subject is a new folder plus a new entry in that file, with a `color`, a `hello` line and an `icon` (an SVG path on a 24 by 24 grid).
2. Run `node tools/release.mjs`. It checks every lesson, rebuilds `courses/outline.json` (the titles the home screen shows) and updates `release.json`. Phones don't see changes until you do this.
3. `git add .`, `git commit -m "New chapter"`, `git push`
4. On the phone: **Settings > Check for new chapters**.

Only changed files are downloaded, and nothing is replaced unless they all arrive intact. Keep existing chapter and lesson `id`s the same, because your progress is saved under them.

## What a lesson looks like

```js
{ id: 'loss', title: 'Loss: scoring a guess', mins: 3,
  blocks: [
    '<p>Text, as HTML.</p>',
    { who: 'tagbot', say: 'A question from tagbot, dibot or metabot (the default)' },
    { title: 'Hands-on part', hint: 'What to do', try(root) { /* sliders, bars and diagrams from js/kit.js */ } },
    { more: ['Go deeper', '<p>Hidden until tapped.</p>'] },
  ],
  links: [['Page title', 'https://example.com/', 'Why it’s worth reading']], // required
  key: 'The one-line takeaway.',
  quiz: { q: 'Question?', a: ['The right answer goes first', 'Wrong', 'Wrong'], why: 'Explanation.' } }
```

Answers are shuffled when shown. `js/kit.js` has the sliders, bars and drawing tools (plus `wiki()` and `arx()` for links), and `js/sound.js` makes notes, chords and drums on the device. `js/stage.js` draws moving and 3D pictures: `film()` for an animation with a play button, `space()` for a 3D scene you can turn, and `drag()` for points you can move. `js/tex.js` sets formulas: write `` m`\frac{a}{b}` `` inside a sentence, or `` M`…` `` for one on its own line. The `v.js` file in a course holds its animated and 3D parts.

## Credits

The font is IBM Plex, under the SIL Open Font License (`fonts/LICENSE.txt`).
