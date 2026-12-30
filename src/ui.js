// Общие визуальные помощники: фон сцены, стрелки, форматирование.

export const ARROW_ROT = { left: -90, down: 180, up: 0, right: 90 };

export function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function themeStyle(palette) {
  return `--bg-a:${palette.bgA};--bg-b:${palette.bgB};--bg-c:${palette.bgC};--accent:${palette.accent};--accent-2:${palette.accent2};--floor:${palette.floor};--glow:${palette.glow};--lane:${palette.lane};`;
}

export function formatScore(value) {
  return Math.round(value).toLocaleString('ru-RU');
}

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatPercent(value, digits = 0) {
  return `${(value * 100).toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}

export function arrowSvg(dir) {
  return `<svg class="arrow-svg" viewBox="0 0 64 64" style="transform:rotate(${ARROW_ROT[dir]}deg)" aria-hidden="true">
    <path d="M32 5 L57 30 H45 V55 H19 V30 H7 Z" fill="currentColor" stroke="rgba(10,4,35,.45)" stroke-width="4" stroke-linejoin="round"/>
    <path d="M32 12 L47 27" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

export function lockSvg() {
  return `<svg class="lock-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10 V7 a4 4 0 0 1 8 0 v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="15.5" r="1.6" fill="#1a0d33"/></svg>`;
}

export function crowdSvg() {
  const xs = [60, 180, 295, 420, 545, 665, 790, 910, 1035, 1150];
  let shapes = '';
  xs.forEach((x, i) => {
    const r = 30 + (i % 3) * 4;
    const y = 82 + (i % 2) * 7;
    const cls = i % 2 === 0 ? 'c-a' : 'c-b';
    shapes += `<g class="crowd-person ${cls}" style="--cd:${(i * 0.13).toFixed(2)}s"><circle cx="${x}" cy="${y}" r="${r}"/><ellipse cx="${x}" cy="${y + r + 44}" rx="${r + 17}" ry="48"/></g>`;
  });
  const arms = [
    { d: 'M 150 130 Q 128 84 116 68 M 116 68 L 108 54 M 116 68 L 126 54', cls: 'c-a', cd: 0.05 },
    { d: 'M 370 128 Q 385 80 402 64 M 402 64 L 395 50 M 402 64 L 411 52', cls: 'c-b', cd: 0.2 },
    { d: 'M 610 130 Q 590 92 578 70 M 578 70 L 570 56 M 578 70 L 588 56', cls: 'c-a', cd: 0.35 },
    { d: 'M 870 126 Q 892 82 908 66 M 908 66 L 902 52 M 908 66 L 918 54', cls: 'c-b', cd: 0.1 },
    { d: 'M 1085 128 Q 1068 88 1052 68 M 1052 68 L 1044 54 M 1052 68 L 1062 54', cls: 'c-a', cd: 0.28 },
  ];
  return `<svg class="crowd-svg" viewBox="0 0 1200 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <g fill="currentColor">${shapes}</g>
    <g fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round" stroke-linejoin="round">${arms.map((a) => `<path class="crowd-arm ${a.cls}" style="--cd:${a.cd}s" d="${a.d}"/>`).join('')}</g>
  </svg>`;
}

export function discoBallSvg() {
  const tiles = [];
  for (let row = 0; row < 7; row++) {
    const y = 18 + row * 12;
    const h = 10;
    const w = row === 0 || row === 6 ? 10 : 12;
    const count = row === 0 || row === 6 ? 5 : 7;
    const startX = 60 - (count * w) / 2;
    for (let i = 0; i < count; i++) {
      const shade = ((row + i) % 3 === 0) ? '#fff7c2' : ((row + i) % 3 === 1 ? '#d9f3ff' : '#ffd1ea');
      const op = (0.35 + ((row * 3 + i) % 4) * 0.12).toFixed(2);
      tiles.push(`<rect x="${startX + i * w + 1}" y="${y}" width="${w - 2}" height="${h - 2}" rx="1.5" fill="${shade}" opacity="${op}"/>`);
    }
  }
  return `<svg class="disco-ball-svg" viewBox="0 0 120 140" aria-hidden="true">
    <line x1="60" y1="0" x2="60" y2="18" stroke="rgba(255,255,255,.45)" stroke-width="2"/>
    <defs>
      <radialGradient id="dballG" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="#d7ecff"/>
        <stop offset="100%" stop-color="#8aa0c8"/>
      </radialGradient>
      <clipPath id="dballClip"><circle cx="60" cy="58" r="34"/></clipPath>
    </defs>
    <circle cx="60" cy="58" r="36" fill="rgba(255,255,255,.12)" />
    <circle cx="60" cy="58" r="34" fill="url(#dballG)" />
    <g clip-path="url(#dballClip)">${tiles.join('')}</g>
    <circle cx="48" cy="44" r="8" fill="rgba(255,255,255,.55)"/>
    <circle cx="60" cy="58" r="34" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2"/>
  </svg>`;
}

export function sceneBg() {
  return `<div class="bg" aria-hidden="true">
    <div class="bg-glow g1"></div>
    <div class="bg-glow g2"></div>
    <div class="bg-glow g3"></div>
    <div class="bg-strobe" id="bg-strobe"></div>
    <div class="bg-beams">
      <span class="bg-beam beam1"></span><span class="bg-beam beam2"></span>
      <span class="bg-beam beam3"></span><span class="bg-beam beam4"></span>
    </div>
    <div class="bg-ring r1"></div>
    <div class="bg-ring r2"></div>
    <div class="disco-ball" id="disco-ball">
      ${discoBallSvg()}
      <div class="disco-rays">
        <span class="dray r1"></span><span class="dray r2"></span><span class="dray r3"></span>
        <span class="dray r4"></span><span class="dray r5"></span><span class="dray r6"></span>
      </div>
      <div class="disco-spots" aria-hidden="true">
        <span class="spot s1"></span><span class="spot s2"></span><span class="spot s3"></span>
        <span class="spot s4"></span><span class="spot s5"></span>
      </div>
    </div>
    <div class="bg-grid"></div>
    <div class="bg-crowd" id="bg-crowd">${crowdSvg()}</div>
    <div class="shout-layer" id="shout-layer" aria-hidden="true"></div>
    <div class="bg-vignette"></div>
  </div>`;
}