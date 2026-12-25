// Metabot, Tagbot and Dibot, redrawn as SVG from the film's proportions. Feet at y=0.
const I = 'stroke="#1b2138" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const rings = (x, y, w, n, gap) => Array.from({ length: n }, (_, i) => `<path d="M${x + 3} ${y + gap * (i + 1)}h${w - 6}" stroke="#1b2138" stroke-width="2"/>`).join('');
const B = '#b9c0ca', BD = '#8a93a2', FOOT = '#4a505c'; // steel, as in the film
const eyes = (mood, look) => [-30, 30].map(x => mood === 'dizzy'
  ? `<path d="M${x - 11} -337l22 22m0-22l-22 22" ${I} fill="none"/>`
  : `<g class="eye"><rect x="${x - 17}" y="${mood === 'shock' ? -340 : -336}" width="34" height="${mood === 'shock' ? 27 : 20}" rx="3" fill="#fff" ${I} stroke-width="3"/><rect x="${x - 7 + look * 7}" y="-334" width="14" height="16" rx="2" fill="#16181d"/><rect x="${x - 4 + look * 7}" y="-333" width="5" height="5" fill="#fff"/></g>`).join('');
const mouth = { happy: '<path d="M-22 -292q22 15 44 0" fill="none" ' + I + '/>', shock: '<rect x="-16" y="-296" width="32" height="17" rx="4" fill="#3a1630" ' + I + '/>', dizzy: '<path d="M-24 -286q8-10 16 0t16 0t16 0" fill="none" ' + I + '/>', think: '<path d="M-14 -286h30" fill="none" ' + I + '/>' };
const mbHead = (mood = 'happy', look = 0) => `
 <g class="ant"><path d="M-40 -362v-46M40 -362v-46" stroke="#1b2138" stroke-width="9"/><path d="M-40 -364v-44M40 -364v-44" stroke="#a9b1c4" stroke-width="4"/><circle cx="-40" cy="-416" r="11" fill="#f5813a" ${I}/><circle cx="40" cy="-416" r="11" fill="#f5813a" ${I}/></g>
 <rect x="-16" y="-264" width="32" height="32" fill="${BD}" ${I}/>${rings(-16, -264, 32, 3, 8)}
 <rect x="-58" y="-364" width="116" height="102" rx="5" fill="${B}" ${I}/><path d="M46 -360h10v94h-94v-9h84z" fill="${BD}" opacity=".55"/>
 ${eyes(mood, look)}${mouth[mood] || mouth.happy}`;
const mbArm = (side, a) => `<g transform="translate(${side * 62} -222) rotate(${-side * a})"><rect x="-12" width="24" height="98" rx="4" fill="${B}" ${I}/>${rings(-12, 0, 24, 5, 16)}<rect x="-16" y="98" width="32" height="26" rx="4" fill="${BD}" ${I}/></g>`;
const mbBody = (l, r) => `
 ${[-28, 28].map(x => `<rect x="${x - 16}" y="-112" width="32" height="92" fill="${B}" ${I}/>${rings(x - 16, -112, 32, 4, 18)}<rect x="${x - 26}" y="-24" width="52" height="24" rx="6" fill="${FOOT}" ${I}/>`).join('')}
 ${mbArm(-1, l)}<rect x="-62" y="-235" width="124" height="128" rx="5" fill="${B}" ${I}/><path d="M50 -231h10v120h-116v-9h106z" fill="${BD}" opacity=".55"/>
 <rect x="-38" y="-205" width="76" height="54" rx="6" fill="#8bebdc" ${I}/><path d="M-26 -178q9-14 18 0t18 0t16 0" fill="none" stroke="#17695e" stroke-width="4" stroke-linecap="round"/>${mbArm(1, r)}`;
export const metabot = ({ mood, look, l = 10, r = 10 } = {}) => `<g class="bot">${mbBody(l, r)}<g class="head">${mbHead(mood, look)}</g></g>`;
export const metabotFace = (mood, look) => `<svg class="face" viewBox="-72 -436 144 182" aria-hidden="true">${mbHead(mood, look)}</svg>`;
export const tagbot = (r = 10) => `<g class="bot">
 ${[-22, 22].map(x => `<path d="M${x} -150v80" stroke="#8a8f9c" stroke-width="9"/><rect x="${x - 14}" y="-78" width="28" height="60" rx="4" fill="#f7f3ea" ${I}/><rect x="${x - 19}" y="-22" width="40" height="22" rx="7" fill="#e23b3b" ${I}/>`).join('')}
 <path d="M-40 -184q2 38 40 38t40-38z" fill="#e23b3b" ${I}/>
 ${[[-1, 10], [1, r]].map(([s, a]) => `<g transform="translate(${s * 60} -250) rotate(${-s * a})"><circle r="12" fill="#8a8f9c" ${I}/><rect x="-10" y="6" width="20" height="78" rx="6" fill="#f7f3ea" ${I}/><circle cy="92" r="13" fill="#f7f3ea" ${I}/></g>`).join('')}
 <path d="M-60 -262c2 52 20 78 60 80c40-2 58-28 60-80z" fill="#f7f3ea" ${I}/><path d="M0 -262v78" stroke="#1b2138" stroke-width="2"/>
 <circle cy="-330" r="56" fill="#f7f3ea" ${I}/><circle cx="-20" cy="-326" r="13" fill="#fff" ${I}/><circle cx="20" cy="-326" r="13" fill="#fff" ${I}/><circle cx="-17" cy="-325" r="6"/><circle cx="23" cy="-325" r="6"/>
 <path d="M-15 -298q15 12 30 0" fill="none" ${I}/><path d="M-58 -352a58 44 0 0 1 116 0q-58 14-116 0z" fill="#e23b3b" ${I}/><path d="M-18 -350q18-32 36 0z" fill="#f7f3ea" ${I}/></g>`;
export const tagbotFace = () => `<svg class="face" viewBox="-72 -412 144 146" aria-hidden="true">${tagbot()}</svg>`;
export const dibot = () => `<g class="bot"><rect x="-86" y="-50" width="172" height="50" rx="25" fill="#5b5f6b" ${I}/>${[-54, -18, 18, 54].map(x => `<circle cx="${x}" cy="-25" r="15" fill="#a3a8b5" ${I}/>`).join('')}
 <path d="M-64 -48v-122a64 64 0 0 1 128 0v122z" fill="#f6c21c" ${I}/><rect x="-40" y="-96" width="80" height="28" rx="8" fill="#c9990b" ${I}/><circle cx="-20" cy="-82" r="5" fill="#ff5a5a"/><circle cy="-82" r="5" fill="#8dffae"/><circle cx="20" cy="-82" r="5" fill="#8adcff"/>
 <path d="M0 -234v-28l-14-18m14 18l14-18" fill="none" ${I} style="stroke-width:9"/><path d="M0 -236v-26l-14-18m14 18l14-18" fill="none" stroke="#c3cad9" stroke-width="4" stroke-linecap="round"/><circle cy="-172" r="34" fill="#eef3f9" ${I}/><circle cy="-170" r="20" fill="#39b6ff" ${I}/><circle cy="-170" r="9" fill="#0b2440"/><circle cx="-6" cy="-178" r="5" fill="#fff"/><rect x="-20" y="-130" width="40" height="10" rx="5" fill="#4a3b10"/></g>`;
export const dibotFace = () => `<svg class="face" viewBox="-80 -290 160 200" aria-hidden="true">${dibot()}</svg>`;
export const faces = { metabot: metabotFace, tagbot: tagbotFace, dibot: dibotFace };

// The home scene: daytime in light mode, night in dark mode (all colours are CSS variables).
const bldg = (x, w, hh, c, roof) => `<g><rect x="${x}" y="${250 - hh}" width="${w}" height="${hh}" rx="5" fill="var(${c})"/>${roof ? `<path d="M${x} ${252 - hh}a${w / 2} ${w / 2} 0 0 1 ${w} 0z" fill="var(${c})"/>` : ''}<rect x="${x + w * .72}" y="${250 - hh}" width="${w * .28}" height="${hh}" fill="#0b1540" opacity=".12"/>${Array.from({ length: Math.floor(hh / 24) - 1 }, (_, r) => [0, 1, 2].map(k => `<rect x="${x + w * (.16 + k * .26)}" y="${264 - hh + r * 24}" width="${w * .15}" height="11" rx="2" fill="var(--win)" opacity="${(r * 3 + k * 5 + x) % 4 ? 1 : .3}"/>`).join('')).join('')}</g>`;
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-34" width="10" height="36" fill="#8a5a3b"/><circle cx="-13" cy="-46" r="20" fill="var(--leaf2)"/><circle cx="13" cy="-46" r="20" fill="var(--leaf2)"/><circle cy="-62" r="23" fill="var(--leaf)"/></g>`;
// The rest of the city, visible only on wide screens.
const WIDE = [[-600, 50, 90, '--b2'], [-540, 44, 120, '--b1', 1], [-486, 52, 76, '--b3'], [-424, 46, 104, '--b2'], [-370, 50, 84, '--b1'], [-310, 42, 122, '--b3', 1], [-260, 52, 92, '--b2'], [-198, 46, 72, '--b1'], [-146, 44, 112, '--b3'], [456, 44, 120, '--b1', 1], [508, 52, 80, '--b3'], [568, 46, 106, '--b2'], [622, 50, 74, '--b1'], [680, 42, 118, '--b3', 1], [732, 52, 90, '--b2'], [792, 46, 108, '--b1'], [846, 50, 78, '--b3'], [904, 44, 112, '--b2', 1]];
export const scene = () => `<svg class="scene" viewBox="0 0 400 330" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
 <rect x="-600" y="-300" width="1600" height="700" fill="url(#sky)"/>
 <g class="stars">${[[30, 60], [90, 30], [150, 78], [215, 28], [255, 96], [372, 118], [20, 128], [300, 24], [120, 118]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.2 + i % 3 * .6}" fill="#fff"/>`).join('')}</g>
 <circle cx="336" cy="76" r="29" fill="var(--orb)"/><g class="stars"><circle cx="327" cy="69" r="6" fill="#e3cf84"/><circle cx="345" cy="83" r="4" fill="#e3cf84"/><circle cx="342" cy="62" r="3" fill="#e3cf84"/></g>
 <g fill="var(--cloud)"><path d="M24 118a15 15 0 0 1 22-15a22 22 0 0 1 41 4a14 14 0 0 1 9 26h-66a12 12 0 0 1-6-15z"/><path d="M236 138a11 11 0 0 1 16-11a17 17 0 0 1 31 3a11 11 0 0 1 6 20h-49a10 10 0 0 1-4-12z"/></g>
 <g opacity=".5">${bldg(-6, 44, 100, '--b3')}${bldg(150, 40, 118, '--b1')}${bldg(258, 40, 104, '--b2', 1)}</g>
 ${bldg(-60, 48, 90, '--b1')}${bldg(36, 48, 84, '--b1')}${bldg(88, 42, 112, '--b2', 1)}${bldg(288, 46, 78, '--b3')}${bldg(340, 52, 116, '--b1')}${bldg(398, 48, 88, '--b2')}${WIDE.map(([x, w, hh, c, r]) => bldg(x, w, hh, c, r)).join('')}
 <path d="M-600 256q300-34 640-20t960 14v200h-1600z" fill="var(--grass)"/><path d="M-600 296q500-34 900-10t700 0v160h-1600z" fill="var(--grass2)"/>
 ${tree(26, 268, .82)}${tree(384, 274, 1)}${tree(-110, 276, 1.1)}${tree(-260, 270, .9)}${tree(-420, 280, 1.1)}${tree(520, 278, 1.1)}${tree(670, 274, .9)}${tree(830, 282, 1.1)}
 <ellipse cx="200" cy="309" rx="50" ry="7" fill="#07122e" opacity=".25"/><ellipse cx="102" cy="311" rx="32" ry="5" fill="#07122e" opacity=".25"/><ellipse cx="303" cy="313" rx="42" ry="6" fill="#07122e" opacity=".25"/>
 <g transform="translate(200 308) scale(.47)">${metabot({ r: 146 })}</g><g transform="translate(102 310) scale(.36)">${tagbot()}</g><g transform="translate(303 312) scale(.4)">${dibot()}</g></svg>`;
