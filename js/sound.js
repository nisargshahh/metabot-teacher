// Every sound is generated on the device. Nothing is downloaded.
let ac, bus, wave, timers = [];
function ready() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { navigator.audioSession.type = 'playback'; } catch { /* older phones: the silent switch mutes sound */ }
    wave = ac.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .46, .3, .13, .1, .05, .03, .02]));
  }
  if (ac.state !== 'running') ac.resume();
  if (!bus) { const c = ac.createDynamicsCompressor(); bus = ac.createGain(); bus.gain.value = .85; bus.connect(c); c.connect(ac.destination); }
  return ac;
}
export function stop() { timers.forEach(clearTimeout); timers = []; if (bus) { const b = bus; bus = null; b.gain.setTargetAtTime(0, ac.currentTime, .015); setTimeout(() => b.disconnect(), 150); } }
export const hz = m => 440 * 2 ** ((m - 69) / 12);
export function tone(f, { at = 0, dur = .9, vol = .2, pure = false } = {}) {
  const c = ready(), t = c.currentTime + .03 + at, o = c.createOscillator(), g = c.createGain();
  if (pure) o.type = 'sine'; else o.setPeriodicWave(wave);
  o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
  if (pure) g.gain.setValueAtTime(vol, t + dur - .04); else g.gain.exponentialRampToValueAtTime(vol * .22, t + dur);
  g.gain.linearRampToValueAtTime(0, t + dur + .06); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .1);
}
export const note = (m, o) => tone(hz(m), o);
export const chord = (ms, { vol = .3, ...o } = {}) => ms.forEach(m => note(m, { ...o, vol: vol / Math.sqrt(ms.length) }));
export function drum(kind, at = 0, vol = 1) {
  const c = ready(), t = c.currentTime + .03 + at, g = c.createGain(); g.connect(bus);
  if (kind === 'kick' || kind === 'click' || kind === 'CLICK') {
    const o = c.createOscillator(), k = kind === 'kick', d = k ? .25 : .05, f = k ? 140 : kind === 'CLICK' ? 1500 : 950;
    o.frequency.setValueAtTime(f, t); if (k) o.frequency.exponentialRampToValueAtTime(45, t + .12);
    g.gain.setValueAtTime((k ? .8 : .35) * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); o.start(t); o.stop(t + d); return;
  }
  const d = kind === 'snare' ? .16 : .05, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; f.type = 'highpass'; f.frequency.value = kind === 'snare' ? 1400 : 7000;
  g.gain.setValueAtTime((kind === 'snare' ? .4 : .2) * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g); s.start(t);
}
export const later = (s, f) => { timers.push(setTimeout(f, s * 1000 + 30)); };
// play([[startBeat, [midi notes], lengthInBeats], …]): show(index) highlights each event, then show(-1)
export function play(events, bpm = 100, show = () => {}) {
  stop(); const b = 60 / bpm; let end = 0;
  events.forEach(([at, ms, len = 1], i) => { if (ms.length) chord(ms, { at: at * b, dur: len * b * .92 }); later(at * b, () => show(i)); end = Math.max(end, (at + len) * b); });
  later(end, () => show(-1)); return end;
}
// ---------- on-screen instruments
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const nameOf = (m, flat) => (flat ? FLATS : NAMES)[((m % 12) + 12) % 12];
export function piano(root, { lo = 60, hi = 76, tap } = {}) {
  const el = document.createElement('div'), keys = {}; el.className = 'piano'; const black = m => [1, 3, 6, 8, 10].includes(m % 12);
  let whites = 0; for (let m = lo; m <= hi; m++) if (!black(m)) whites++;
  let n = 0; for (let m = lo; m <= hi; m++) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', nameOf(m) + (Math.floor(m / 12) - 1)); keys[m] = b;
    if (black(m)) { b.className = 'k'; b.style.left = n / whites * 100 + '%'; b.style.width = 62 / whites + '%'; } else { b.className = 'w'; n++; }
    b.addEventListener('click', () => { note(m); tap?.(m); }); el.append(b);
  }
  root.append(el);
  return marks => { for (const m in keys) { const v = marks[m]; keys[m].classList.toggle('hot', v !== undefined); keys[m].textContent = v ?? ''; } };
}
// Treble staff as an SVG string. notes: [midi letter-step above C4, label, highlighted, filled, accidental]
export const STEP = { C4: 0, D4: 1, E4: 2, F4: 3, G4: 4, A4: 5, B4: 6, C5: 7, D5: 8, E5: 9, F5: 10, G5: 11, A5: 12 };
export function staff(notes, { x0 = 78, gap = 34, w = 340, y0 = 88, clef = 'treble' } = {}) {
  const y = s => y0 - (s - 2) * 6; // step 2 (E4) sits on the bottom line, lines are 12 apart
  const lines = [2, 4, 6, 8, 10].map(s => `<path class="wire" d="M8 ${y(s)}H${w - 6}"/>`).join('');
  const g = y(4), f = y(8), c = clef === 'treble' ? `<path fill="none" stroke="var(--ink)" stroke-width="2.800" stroke-linecap="round" d="M31 ${g + 1}c0-7 10-7 10 1 0 9-17 9-18-2-1-15 17-21 16-38 0-8-6-9-8-1-2 9 5 38 6 53 1 10-11 11-12 4"/>` : `<circle cx="22" cy="${f}" r="4" fill="var(--ink)"/><path fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" d="M21 ${f - 2}c1-13 19-12 19 2 0 14-10 21-20 26"/><circle cx="46" cy="${f - 6}" r="2.500" fill="var(--ink)"/><circle cx="46" cy="${f + 6}" r="2.500" fill="var(--ink)"/>`;
  return lines + c + notes.map(([s, label, hot, filled = true, acc], i) => {
    const x = x0 + i * gap, Y = y(s), up = s < 6; let led = '';
    for (let k = 0; k >= s; k -= 2) led += `<path class="wire" d="M${x - 12} ${y(k)}h24"/>`; for (let k = 12; k <= s; k += 2) led += `<path class="wire" d="M${x - 12} ${y(k)}h24"/>`;
    const col = hot ? 'var(--c)' : 'var(--ink)';
    return led + `<ellipse cx="${x}" cy="${Y}" rx="7.500" ry="5.500" transform="rotate(-18 ${x} ${Y})" fill="${filled ? col : 'none'}" stroke="${col}" stroke-width="2"/><path d="M${up ? x + 7 : x - 7} ${Y}v${up ? -36 : 36}" stroke="${col}" stroke-width="2"/>${acc ? `<text x="${x - 21}" y="${Y + 5}">${acc}</text>` : ''}${label ? `<text x="${x}" y="${y0 + 42}" text-anchor="middle" class="${hot ? 'ct' : ''}">${label}</text>` : ''}`;
  }).join('');
}
