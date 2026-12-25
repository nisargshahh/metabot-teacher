// Typesets a small slice of LaTeX as plain HTML, so formulas need no library and no special font.
// Use as tags: m`\frac{a}{b}` inside a sentence, M`...` on its own line.
const S = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', eta: 'η', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', psi: 'ψ', omega: 'ω', Delta: 'Δ', Lambda: 'Λ', Sigma: 'Σ', Phi: 'Φ', Omega: 'Ω', partial: '∂', nabla: '∇', infty: '∞', ell: 'ℓ', T: '⊤', R: 'ℝ', N: 'ℕ', L: 'ℒ', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱', emptyset: '∅', prime: '′', neg: '¬', forall: '∀', exists: '∃', star: '∗', langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', '|': '‖', '{': '{', '}': '}', '%': '%' };
const OP = { leftarrow: '←',  cdot: '·', times: '×', le: '≤', ge: '≥', ne: '≠', approx: '≈', sim: '∼', propto: '∝', in: '∈', notin: '∉', subseteq: '⊆', cup: '∪', cap: '∩', to: '→', gets: '←', iff: '⇔', implies: '⇒', odot: '⊙', oplus: '⊕', pm: '±', mid: '|', perp: '⊥', wedge: '∧', vee: '∨', ll: '≪', gg: '≫', circ: '∘', equiv: '≡' };
const BIG = { sum: '∑', prod: '∏', int: '∫' }, FN = ['log', 'ln', 'exp', 'sin', 'cos', 'tan', 'tanh', 'max', 'min', 'argmax', 'argmin', 'det', 'tr', 'rank', 'sign', 'diag', 'Var', 'Cov', 'softmax', 'dim', 'null', 'lim', 'KL'], UNDER = ['max', 'min', 'argmax', 'argmin', 'lim'];
const esc = c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c] || c);
export function tex(src, big = false) {
  let i = 0, tight = true; // tight: a minus sign here is a sign, not a subtraction
  const ws = () => { while (/\s/.test(src[i])) i++; }, word = () => { const w = src.slice(i).match(/^[A-Za-z]+|^./)[0]; i += w.length; return w; };
  const group = () => { ws(); if (src[i] !== '{') return atom()[0]; i++; const keep = tight; tight = true; const r = seq(() => src[i] === '}'); i++; tight = keep; return r; };
  const raw = () => { ws(); const a = src.indexOf('}', i), r = src.slice(i + 1, a); i = a + 1; return r; };
  const op = c => { const u = tight && (c === '−' || c === '+' || c === '±'); tight = true; return [u ? c : `<span class="op">${c}</span>`]; };
  const val = (h, kind) => { tight = false; return [h, kind]; };
  function env(name) {
    const rows = [[]], keep = tight; let cell = '';
    const end = () => { rows.at(-1).push(cell); cell = ''; };
    for (;;) { tight = true; cell += seq(() => src[i] === '&' || src.startsWith('\\\\', i) || src.startsWith('\\end', i)); end(); if (src[i] === '&') i++; else if (src.startsWith('\\\\', i)) { i += 2; rows.push([]); } else { i += 4; raw(); break; } }
    tight = keep; const n = Math.max(...rows.map(r => r.length));
    return `<span class="mx ${name}" style="grid-template-columns:repeat(${n},auto)">${rows.flatMap(r => Array.from({ length: n }, (_, k) => `<span>${r[k] ?? ''}</span>`)).join('')}</span>`;
  }
  function atom() {
    ws(); const c = src[i++];
    if (c === '{') { i--; return val(group()); }
    if (c === '\\') {
      if (src[i] === ',' || src[i] === ';' || src[i] === ' ') { i++; return ['<span class="sp"></span>']; }
      const w = word();
      if (w === 'frac') { const a = group(), b = group(); return val(`<span class="fr"><span>${a}</span><span>${b}</span></span>`); }
      if (w === 'binom') { const a = group(), b = group(); return val(`<span class="lr pr"><span class="fr nb"><span>${a}</span><span>${b}</span></span></span>`); }
      if (w === 'sqrt') return val(`<span class="rt">√<span>${group()}</span></span>`);
      if (w === 'hat' || w === 'tilde') return val(`<span class="ac" data-a="${w === 'hat' ? 'ˆ' : '˜'}">${group()}</span>`);
      if (w === 'bar') return val(`<span class="ov">${group()}</span>`);
      if (w === 'text') return val(`<span class="tx">${raw()}</span>`);
      if (w === 'mathbf' || w === 'bf') return val(`<b>${group()}</b>`);
      if (w === 'c') return val(`<span class="hl">${group()}</span>`); // coloured
      if (w === 'under') { const a = group(), b = group(); return val(`<span class="un"><span>${a}</span><small>${b}</small></span>`); }
      if (w === 'begin') return val(env(raw()));
      if (w === 'left') { let o = src[i++]; if (o === '\\') o = src[i++]; tight = true; const r = seq(() => src.startsWith('\\right', i)); i += 6; if (src[i] === '\\') i++; i++; return val(`<span class="lr ${{ '(': 'pr', '[': 'sq', '|': 'vb', '{': 'cu' }[o] || ''}">${r}</span>`); }
      if (BIG[w]) { tight = true; return [`<span class="bg${w === 'int' ? ' in' : ''}">${BIG[w]}</span>`, big && w !== 'int' ? 'lim' : '']; }
      if (FN.includes(w)) { tight = true; return [`<span class="fn">${w.replace('arg', 'arg ')}</span>`, big && UNDER.includes(w) ? 'lim' : '']; }
      if (OP[w]) return op(OP[w]);
      if (w in S) return val('αβγδεηθκλμνξπρστφψω'.includes(S[w]) ? `<i>${S[w]}</i>` : S[w]);
      throw new Error('tex: unknown \\' + w + ' in ' + src);
    }
    if (/[A-Za-z]/.test(c)) return val(`<i>${c}</i>`);
    if (/[0-9.]/.test(c)) { let n = c; while (/[0-9.]/.test(src[i] || '')) n += src[i++]; return val(n); }
    if (c === '-') return op('−'); if ('=+<>:'.includes(c)) return op(esc(c)); if (c === '*') return op('·');
    if (c === ',') { tight = true; return [',<span class="sp"></span>']; } if (c === "'") return val('′');
    if ('(['.includes(c) || (c === '|' && tight)) { tight = true; return [c]; }
    return val(esc(c));
  }
  function seq(stop) {
    let out = '';
    for (ws(); i < src.length && !stop(); ws()) {
      const [a, kind] = atom(), was = tight; let up = '', dn = ''; ws();
      while (src[i] === '^' || src[i] === '_') { const k = src[i++]; tight = true; const g = group(); if (k === '^') up = g; else dn = g; ws(); }
      tight = was;
      out += !up && !dn ? a : kind === 'lim' ? `<span class="lm"><small>${up}</small>${a}<small>${dn}</small></span>` : up && dn ? `${a}<span class="ss"><small>${up}</small><small>${dn}</small></span>` : a + (up ? `<sup>${up}</sup>` : `<sub>${dn}</sub>`);
    }
    return out;
  }
  return seq(() => false);
}
const say = s => s.replace(/\\(begin|end)\{\w+\}/g, ' ').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\(text|mathbf|left|right|c|bf)(?![A-Za-z])/g, '').replace(/\\\\|&/g, '; ').replace(/\\/g, '').replace(/[{}]/g, '').replace(/"/g, '').replace(/</g, '&lt;').replace(/\s+/g, ' ').trim();
export const m = (s, ...v) => { const t = String.raw(s, ...v); return `<span class="ma" role="math" aria-label="${say(t)}">${tex(t)}</span>`; };
// A long gap (\; three times or more) is where a wide line may break on a narrow screen
export const M = (s, ...v) => { const t = String.raw(s, ...v); return `<div class="eq" role="math" tabindex="0" aria-label="${say(t)}">${t.split(/(?:\\;\s*){3,}/).map(q => `<span class="ma">${tex(q, true)}</span>`).join(' ')}</div>`; };
