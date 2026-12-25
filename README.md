# Metabot Teacher

An offline learning app for your phone. No accounts, no AI calls, no tracking. Plain HTML, CSS and JavaScript with nothing to install or build.

## Put it on your phone (once)

1. On github.com, create a new **public** repository called `metabot-teacher`, without a README.
2. From inside this folder, push it (replace `YOUR-NAME`):

   ```
   git init -b main
   git add .
   git commit -m "Metabot Teacher"
   git remote add origin https://github.com/YOUR-NAME/metabot-teacher.git
   git push -u origin main
   ```

3. In the repository, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
4. After a minute or two, open `https://YOUR-NAME.github.io/metabot-teacher/` on your phone.
   - Android (Chrome): menu > **Add to Home screen** > **Install**
   - iPhone (Safari): Share > **Add to Home Screen**
5. Open it from the home screen once while online. When Settings says "ready offline", you're done.

## Add chapters later

1. Add a chapter file such as `courses/llm/8-something.js`, and list it in `courses/index.json`. A new subject is a new folder plus a new entry in that file.
2. Run `node tools/release.mjs`. It checks every lesson and updates `release.json`. Phones don't see changes until you do this.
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
  key: 'The one-line takeaway.',
  quiz: { q: 'Question?', a: ['The right answer goes first', 'Wrong', 'Wrong'], why: 'Explanation.' } }
```

Answers are shuffled when shown.
