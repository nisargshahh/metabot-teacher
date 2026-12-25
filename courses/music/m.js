// Spelling and note helpers shared by the music chapters.
export const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const pcOf = n => (PC[n[0]] + (n.match(/♯/g) || []).length - (n.match(/♭/g) || []).length + 12) % 12;
// spell('E♭', [0,4,7], [0,2,4]) gives the right letter for each step, so E♭ minor has G♭ and not F♯
export const spell = (root, semis, degs = semis.map((_, i) => i)) => semis.map((s, i) => { const L = LET[(LET.indexOf(root[0]) + degs[i]) % 7]; let d = ((pcOf(root) + s - PC[L]) % 12 + 12) % 12; if (d > 6) d -= 12; return L + (d > 0 ? '♯'.repeat(d) : '♭'.repeat(-d)); });
export const marks = names => { const o = {}; for (let m = 60; m <= 72; m++) { const n = names.find(x => pcOf(x) === m % 12); if (n) o[m] = n; } return o; };
export const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
export const base = root => { const m = 60 + pcOf(root); return m > 65 ? m - 12 : m; };
export const lesson = (n, title, why) => [`${title} (musictheory.net)`, 'https://www.musictheory.net/lessons/' + n, why];
export const ABLETON = ['Learning Music', 'https://learningmusic.ableton.com/', 'Ableton’s free interactive course on beats, melodies and chords.'];
