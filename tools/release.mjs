// Run after changing anything:  node tools/release.mjs
// Lists every app file with its fingerprint, so phones download only what changed.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = {};
const add = p => { files[p] = createHash('sha256').update(readFileSync(join(root, p))).digest('hex'); };
const walk = d => readdirSync(join(root, d), { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(`${d}/${e.name}`) : add(`${d}/${e.name}`));
['index.html', 'app.css', 'manifest.webmanifest'].forEach(add);
// Catch broken chapters before they reach a phone.
let lessons = 0; const problems = [], outline = [];
for (const c of JSON.parse(readFileSync(join(root, 'courses/index.json'), 'utf8'))) {
  const chapters = []; outline.push({ ...c, chapters });
  for (const f of c.chapters) {
    const ch = (await import(pathToFileURL(join(root, 'courses', c.id, f)))).default;
    chapters.push({ file: f, id: ch.id, title: ch.title, blurb: ch.blurb, color: ch.color, lessons: ch.lessons.map(({ id, title, mins, key }) => ({ id, title, mins, key })) });
    const ids = new Set();
    for (const l of ch.lessons) {
      lessons++;
      if (ids.has(l.id)) problems.push(`${f}: duplicate lesson id ${l.id}`); ids.add(l.id);
      if (!l.key) problems.push(`${f}/${l.id}: no key takeaway`);
      if (!l.links?.length || l.links.some(k => k.length !== 3 || !k[1].startsWith('https://'))) problems.push(`${f}/${l.id}: needs sources [title, https link, note]`);
      if (!l.quiz || l.quiz.a.length < 3 || !l.quiz.why) problems.push(`${f}/${l.id}: incomplete quiz`);
    }
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
// The home screen reads only this outline. Lessons load when they are opened.
writeFileSync(join(root, 'courses/outline.json'), JSON.stringify(outline) + '\n');
['js', 'icons', 'fonts', 'courses'].forEach(walk);
const now = new Date(), p = n => String(n).padStart(2, '0');
const version = `${now.getFullYear()}.${p(now.getMonth() + 1)}.${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}`;
writeFileSync(join(root, 'release.json'), JSON.stringify({ version, files }, null, 1) + '\n');
console.log(`Release ${version}: ${Object.keys(files).length} files, ${lessons} lessons.`);
