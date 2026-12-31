// Данные песен, генерация стрелок и музыкальных событий.
// Всё детерминировано: одна и та же песня всегда звучит и летит одинаково.
import { STORY } from './story.js';

export const DIRS = ['left', 'down', 'up', 'right'];
export const DIR_LABEL = { left: 'влево', down: 'вниз', up: 'вверх', right: 'вправо' };
const CHAR_TO_DIR = { L: 0, D: 1, U: 2, R: 3 };

export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];
export const DIFFICULTIES = {
  easy: {
    id: 'easy', label: 'Лёгкий', maxTier: 1, approachMs: 1500,
    perfectMs: 75, goodMs: 155, missHp: 9, healPerfect: 1.6, healGood: 0.9,
    oppPressure: 0.5, perfectMood: 1.8, goodMood: 0.9, missMood: 1.6,
    desc: 'Только четверти. Широкое окно, стрелки летят медленно.',
  },
  medium: {
    id: 'medium', label: 'Средний', maxTier: 2, approachMs: 1280,
    perfectMs: 60, goodMs: 125, missHp: 10, healPerfect: 1.5, healGood: 0.8,
    oppPressure: 0.5, perfectMood: 1.8, goodMood: 0.9, missMood: 1.6,
    desc: 'Четверти и восьмые. Классический ритм-баттл.',
  },
  hard: {
    id: 'hard', label: 'Сложный', maxTier: 3, approachMs: 1080,
    perfectMs: 45, goodMs: 100, missHp: 12, healPerfect: 1.4, healGood: 0.7,
    oppPressure: 0.5, perfectMood: 1.8, goodMood: 0.9, missMood: 1.6,
    desc: 'Все шестнадцатые, быстрые стрелки и короткое окно.',
  },
};

/* ---------- теория ---------- */
const PITCH_CLASS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function toMidi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error('Нота не распознана: ' + name);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + PITCH_CLASS[m[1]] + acc;
}
const QUALITY = {
  m: [0, 3, 7, 10],
  M: [0, 4, 7, 12],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  7: [0, 4, 7, 10],
};
function ch(name, quality) {
  const root = toMidi(name);
  const tones = QUALITY[quality];
  if (!tones) throw new Error('Аккорд не распознан: ' + name + quality);
  return { name: name + quality, root, tones };
}

/* ---------- паттерны стрелок ----------
   q — 4 четверти (уровень 1), e — 4 восьмые-и (уровень 2),
   s — 8 шестнадцатых на слабых долях (уровень 3). */
function P(q, e = '----', s = '--------') {
  if (q.length !== 4 || e.length !== 4 || s.length !== 8) {
    throw new Error(`Паттерн неверной длины: ${q}/${e}/${s}`);
  }
  const out = [];
  const add = (off, char, tier) => {
    if (char === '-') return;
    if (!(char in CHAR_TO_DIR)) throw new Error('Неизвестное направление: ' + char);
    out.push({ off, dir: CHAR_TO_DIR[char], tier });
  };
  for (let i = 0; i < 4; i++) add(i, q[i], 1);
  for (let i = 0; i < 4; i++) add(i + 0.5, e[i], 2);
  for (let i = 0; i < 4; i++) {
    add(i + 0.25, s[i * 2], 3);
    add(i + 0.75, s[i * 2 + 1], 3);
  }
  return out.sort((a, b) => a.off - b.off);
}
const PA = P('LURD', 'DDDR');
const PB = P('DULD', '-UR-', '-R--U-D-');
const PC = P('L-RD', '-U-U');
const PD = P('DRUL', '-D-R', '--U---L-');
const PE = P('URDL', 'D-D-', 'R---U-D-');
const PF = P('LDRU', 'UDUD', '-R-U-D-L');
const PG = P('UDLR', 'DUDU', '--R---L-');
// Паттерны для продолжения: с каждой песней всё плотнее.
const PH = P('LURD', 'DURL', '-L-D-U-R');
const PI = P('DRUL', 'LRUD', 'U-R-D-L-');
const PJ = P('LURD', 'DULR', 'R-L-U-D-');
const PK = P('DRUL', 'RDLU', '-U-D-R-L');
const PL = P('LURD', 'DULR', 'ULDRULDR');
const PM = P('DRUL', 'LRUD', 'RLDURLDU');
const PN = P('UDLR', 'RDUL', 'U-RD-LU-');
const PP = P('URDL', 'LRDU', 'RUL-DRL-');
const PQ = P('DULR', 'ULDR', 'U-LD-R-U');
const PZ = P('LURD', 'DURL', '--------');
const PR = P('RDLU', 'U-L-', 'D---R-U-');
const PS = P('L-UR', '-D-L', '--U---D-');
const PT = P('UDUD', 'LRLR', 'L-R-U-D-');
const PV = P('RULD', '-L-R', 'U---D-L-');
const PW = P('D-LU', 'R-D-', '-U-L-R--');
const PX = P('LRDU', 'UDUD', 'D-L-R-U-');

/* ---------- палитры сцен ---------- */
const PALETTES = {
  barsik: { bgA: '#1a0b4a', bgB: '#3d1066', bgC: '#84206e', accent: '#ff9a3c', accent2: '#22e6c9', floor: '#12072f', glow: '#ff5fa2', lane: '#1b0d4a' },
  tolya: { bgA: '#1b0e09', bgB: '#43170b', bgC: '#8a2d0d', accent: '#ffb000', accent2: '#4dd7ff', floor: '#140905', glow: '#ff7a1a', lane: '#2b130b' },
  zina: { bgA: '#380b3f', bgB: '#6e1642', bgC: '#bd2f58', accent: '#ffd166', accent2: '#ff7eb6', floor: '#28082b', glow: '#ff5fa2', lane: '#330d39' },
  xenon: { bgA: '#080a3a', bgB: '#17106c', bgC: '#0f5f96', accent: '#7dff6b', accent2: '#ff5fd2', floor: '#060629', glow: '#22e6ff', lane: '#0d1652' },
  barsik_boss: { bgA: '#2a0618', bgB: '#5e0f31', bgC: '#98183b', accent: '#ffd447', accent2: '#ff9a3c', floor: '#18040f', glow: '#ff3d6e', lane: '#2c081c' },
};
const pal = (bgA, bgB, bgC, accent, accent2, floor, glow, lane) => ({ bgA, bgB, bgC, accent, accent2, floor, glow, lane });
const PALS2 = {
  fedor: pal('#141c33', '#25375c', '#4a6a9c', '#ffb347', '#7ee7ff', '#0c1324', '#ffcf6b', '#1a2742'),
  rosa: pal('#2a0b3a', '#6a1452', '#c22a78', '#ff7eb6', '#22e6c9', '#1c0728', '#ff5fa2', '#33104a'),
  sansan: pal('#2e0d08', '#6e1e0f', '#b33a18', '#ffd447', '#7ee7ff', '#1e0805', '#ff7a1a', '#3a130c'),
  kesha: pal('#0c2a16', '#1d5a2a', '#3e9a44', '#ffe066', '#ff9f1c', '#081c0e', '#7dff6b', '#12361c'),
  gyuzel: pal('#260b3a', '#4a1470', '#8a2aa8', '#ffd166', '#ff7eb6', '#180726', '#c86bff', '#30104a'),
  robot: pal('#07182a', '#0f344d', '#1a6a85', '#7ee7ff', '#ff5fa2', '#04101c', '#22e6ff', '#0c2538'),
  gosha: pal('#2a0912', '#631228', '#a82a3a', '#ffd447', '#22e6c9', '#1c0610', '#ff5454', '#38101a'),
  snezhana: pal('#2a0a36', '#781a6e', '#d13aa8', '#7ef9ff', '#ffd447', '#1c0724', '#ff5fd2', '#36104a'),
  miron: pal('#1a1030', '#4a1e52', '#c24a4a', '#ffb347', '#7ee7ff', '#120a24', '#ff9a5a', '#26163f'),
  bublik: pal('#14203a', '#2a3a6e', '#c2561a', '#ffd447', '#22e6c9', '#0e1628', '#ff9f1c', '#1d2b4d'),
  rokko: pal('#10261a', '#1e4d32', '#3a8a4a', '#c8ff3d', '#ff9f1c', '#0a1a12', '#7dff6b', '#163826'),
  larisa: pal('#1e0830', '#4a1260', '#8a2a8a', '#ffd447', '#ff7eb6', '#140620', '#ff6bd0', '#2a1044'),
  grom: pal('#0a1e2a', '#143e52', '#1f7a8a', '#7dff4f', '#ff5454', '#071620', '#22e6c9', '#0f2e3d'),
  korianr: pal('#101a0a', '#24401a', '#4a7a2a', '#c8ff6b', '#b46bff', '#0a1206', '#9bff4f', '#1a2e14'),
  mayor: pal('#240818', '#5a102a', '#9a2038', '#ffd447', '#ffe9a8', '#180510', '#ffcf4f', '#33101e'),
  baton: pal('#081a2e', '#123a52', '#1f6a82', '#ffb347', '#ffd447', '#06121f', '#22e6ff', '#0e2a40'),
  klasha: pal('#1a0f28', '#3a1a4a', '#7a2a6a', '#ff7eb6', '#7dff6b', '#120a1c', '#ff5fa2', '#2a1638'),
  cheddar: pal('#2a1a06', '#6a3a0a', '#c2841a', '#ffe066', '#ff7eb6', '#1c1104', '#ffbf3f', '#3d260c'),
  mayak: pal('#07182a', '#0e3350', '#1a6a85', '#ffcf4f', '#ff7a4a', '#04101c', '#4fd8ff', '#0c2236'),
  banya: pal('#231208', '#4d2410', '#8a4a1a', '#7dffb0', '#ffb347', '#170b05', '#ffcf6b', '#33190c'),
  fonar: pal('#1a0a24', '#3a1038', '#7a1c3a', '#ffb347', '#ff5fa2', '#12061a', '#ff7a4a', '#2a1230'),
};

/* ============================== ПЕСНИ ============================== */
export const SONGS = [
  {
    id: 'barsik', order: 1, title: 'Ночная шаурма', genre: 'Синт-фанк', bpm: 100, bars: 24,
    opponent: { id: 'barsik', name: 'Барсик', role: 'Кот-диджей' },
    blurb: 'Ночная закусочная, последняя шаурма и очень надутый кот за пультом.',
    place: 'ЗАКУСОЧНАЯ «У БАРСИКА» • 24/7',
    palette: PALETTES.barsik,
    chords: [ch('A3', 'm'), ch('A3', 'm'), ch('D3', 'm'), ch('D3', 'm'), ch('A3', 'm'), ch('F3', 'M'), ch('D3', 'm'), ch('E3', '7')],
    finalChord: ch('A3', 'm'),
    structure: [['none', PA, 2], ['opp', PA, 4], ['player', PA, 4], ['opp', PB, 2], ['player', PB, 2], ['trade', PC, 2], ['opp', PD, 2], ['player', PD, 2], ['alternate', PE, 2], ['opp', PF, 1], ['player', PF, 1]],
    drums: { kick: [0, 4, 8, 12, 14], snare: [4, 12], clap: [4, 12], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.42, 0.55], [0.75, 0, 0.25, 0.3], [1.5, 12, 0.25, 0.32], [2, 0, 0.4, 0.5], [2.5, 7, 0.22, 0.3], [3, 12, 0.25, 0.32], [3.5, 10, 0.2, 0.3]],
    comp: { timbre: 'funk', pattern: [[0.75, 0.22, 0.38], [1.5, 0.22, 0.34], [2.75, 0.22, 0.36], [3.5, 0.32, 0.4]] },
    synth: { bassWave: 'sawtooth', bassCutoff: 760, bassQ: 5, bassSub: 0.35, chordTimbre: 'funk', delayTime: 0.27, delayFeedback: 0.22, delayWet: 0.16, drive: 0 },
    voice: { toneOpp: 'cat', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.17, gainPlayer: 0.19, gainGuide: 0.045 },
    meows: [[0, 0.5], [4, 3.5], [10, 1.5], [16, 2.5], [23, 2]],
    story: STORY.barsik,
  },

  {
    id: 'tolya', order: 2, title: 'Искры и специи', genre: 'Электро-рок', bpm: 118, bars: 24,
    opponent: { id: 'tolya', name: 'Дядя Толя', role: 'Сварщик-рокер' },
    blurb: 'Мастерская позади кухни: варит металл, шаурму и мощные риффы.',
    place: 'СВАРОЧНЫЙ ЦЕХ «ИСКРА» • ШАУРМА',
    palette: PALETTES.tolya,
    chords: [ch('E3', 'm'), ch('E3', 'm'), ch('C3', 'M'), ch('D3', 'M'), ch('E3', 'm'), ch('E3', 'm'), ch('G3', 'M'), ch('D3', 'M')],
    finalChord: ch('E3', 'm'),
    structure: [['none', PA, 2], ['opp', PA, 4], ['player', PA, 4], ['trade', PC, 2], ['opp', PB, 2], ['player', PB, 2], ['opp', PC, 2], ['player', PC, 2], ['alternate', PD, 2], ['opp', PE, 1], ['player', PE, 1]],
    drums: { kick: [0, 3, 8, 10], snare: [4, 12], clap: [], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [] },
    bass: [[0, 0, 0.4, 0.55], [0.5, 0, 0.25, 0.32], [1, 0, 0.3, 0.4], [1.5, 0, 0.25, 0.32], [2, 0, 0.4, 0.55], [2.5, 0, 0.25, 0.32], [3, 0, 0.3, 0.4], [3.5, 7, 0.25, 0.34]],
    comp: { timbre: 'rock', pattern: [[0, 1.6, 0.34], [2, 1.3, 0.3], [2.75, 0.25, 0.3]] },
    // Мягче, чем было: меньше перегруза на аккордах, бас тише и общий запас громкости.
    synth: { bassWave: 'sawtooth', bassCutoff: 560, bassQ: 3, bassSub: 0.2, chordTimbre: 'rock', delayTime: 0.22, delayFeedback: 0.16, delayWet: 0.08, drive: 0.06, trim: 0.5 },
    voice: { toneOpp: 'tolya', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.13, gainPlayer: 0.16, gainGuide: 0.04 },
    clangs: [[2, 0], [22, 0]],
    story: STORY.tolya,
  },

  {
    id: 'zina', order: 3, title: 'Бабушкин дроп', genre: 'Фолк-рейв', bpm: 104, bars: 26,
    opponent: { id: 'zina', name: 'Бабушка Зина', role: 'Баянистка-рейвер' },
    blurb: 'Секретный соус охраняет бабушка, которая играет рейв на баяне.',
    place: 'ЧУЛАН СЕКРЕТНОГО СОУСА • РЕЙВ',
    palette: PALETTES.zina,
    chords: [ch('D3', 'm'), ch('D3', 'm'), ch('Bb2', 'M'), ch('C3', 'M'), ch('D3', 'm'), ch('F3', 'M'), ch('G3', 'm'), ch('A3', '7')],
    finalChord: ch('D3', 'm'),
    structure: [['none', PA, 2], ['opp', PA, 4], ['player', PA, 4], ['opp', PB, 2], ['player', PB, 2], ['trade', PC, 2], ['opp', PD, 2], ['player', PD, 2], ['alternate', PE, 2], ['opp', PF, 2], ['player', PF, 1], ['alternate', PF, 1]],
    drums: { kick: [0, 4, 8, 12], snare: [], clap: [4, 12], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.35, 0.5], [0.5, 12, 0.22, 0.45], [1, 7, 0.25, 0.35], [1.5, 12, 0.22, 0.45], [2, 0, 0.35, 0.5], [2.5, 12, 0.22, 0.45], [3, 7, 0.25, 0.35], [3.5, 12, 0.24, 0.45]],
    comp: { timbre: 'accordion', pattern: [[0.5, 0.35, 0.42], [1.5, 0.35, 0.4], [2.5, 0.35, 0.42], [3.5, 0.35, 0.4]] },
    pluck: { steps: [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75], order: [0, 1, 2, 3, 2, 1, 0, 2], octave: 24, gain: 0.13, durSec: 0.16 },
    synth: { bassWave: 'sawtooth', bassCutoff: 880, bassQ: 6, bassSub: 0.25, chordTimbre: 'accordion', delayTime: 0.25, delayFeedback: 0.2, delayWet: 0.13, drive: 0.15 },
    voice: { toneOpp: 'zina', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.16, gainPlayer: 0.19, gainGuide: 0.045 },
    story: STORY.zina,
  },

  {
    id: 'xenon', order: 4, title: 'Космическая шаурма', genre: 'Космо-чиптюн', bpm: 126, bars: 28,
    opponent: { id: 'xenon', name: 'Ксенон', role: 'Посол Пельменя-7' },
    blurb: 'Пришелец прилетел за космическим тмином и требует баттл по всем правилам галактики.',
    place: 'ОРБИТА ГРИЛЯ • ПЕЛЬМЕНЬ-7',
    palette: PALETTES.xenon,
    chords: [ch('F#3', 'm'), ch('F#3', 'm'), ch('D3', 'M'), ch('E3', 'M'), ch('F#3', 'm'), ch('A3', 'M'), ch('D3', 'M'), ch('C#3', '7')],
    finalChord: ch('F#3', 'm'),
    structure: [['none', PA, 2], ['opp', PA, 4], ['player', PA, 4], ['opp', PB, 2], ['player', PB, 2], ['trade', PC, 2], ['opp', PD, 2], ['player', PD, 2], ['alternate', PE, 2], ['opp', PF, 2], ['player', PF, 2], ['alternate', PG, 2]],
    drums: { kick: [0, 4, 8, 12], snare: [], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.3, 0.5], [0.5, 12, 0.22, 0.35], [1, 0, 0.25, 0.4], [1.5, 12, 0.22, 0.35], [2, 0, 0.3, 0.5], [2.5, 12, 0.22, 0.35], [3, 0, 0.25, 0.4], [3.5, 12, 0.22, 0.35], [3.75, 7, 0.15, 0.3]],
    comp: { timbre: 'space', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.8, 0.16] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 1, 2, 3, 1, 2, 3, 0, 2, 3, 0, 1, 3, 2, 1, 0], octave: 24, gain: 0.085, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 920, bassQ: 6, bassSub: 0.25, chordTimbre: 'space', delayTime: 0.31, delayFeedback: 0.3, delayWet: 0.24, drive: 0.1 },
    voice: { toneOpp: 'alien', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.16, gainPlayer: 0.19, gainGuide: 0.045 },
    zaps: [[0, 1.5], [10, 3.25], [20, 2.5], [26, 3.0]],
    story: STORY.xenon,
  },

  {
    id: 'barsik_boss', order: 5, title: 'Мяу-финал', genre: 'Хардкор-рейв', bpm: 142, bars: 28,
    opponent: { id: 'barsik_boss', name: 'Кот-Император Барсик', role: 'Владыка дроп-бита' },
    blurb: 'Главный приз — царская шаурма. На пути стоит Барсик в короне и с микрофоном.',
    place: 'ТРОННЫЙ ЗАЛ ДРОП-БИТА • ФИНАЛ',
    palette: PALETTES.barsik_boss,
    chords: [ch('C3', 'm'), ch('Ab2', 'M'), ch('Eb3', 'M'), ch('Bb2', 'M'), ch('C3', 'm'), ch('Ab2', 'M'), ch('F3', 'm'), ch('G3', '7')],
    finalChord: ch('C3', 'm'),
    structure: [['none', PA, 2], ['opp', PA, 4], ['player', PA, 4], ['opp', PB, 2], ['player', PB, 2], ['trade', PC, 2], ['opp', PD, 2], ['player', PD, 2], ['alternate', PE, 2], ['opp', PF, 2], ['player', PF, 2], ['alternate', PF, 2]],
    drums: { kick: [0, 4, 8, 12, 14], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.2, 0.45], [0.5, 0, 0.32, 0.55], [1, 0, 0.2, 0.42], [1.5, 0, 0.32, 0.55], [2, 0, 0.2, 0.45], [2.5, 0, 0.32, 0.55], [3, 0, 0.2, 0.42], [3.5, 12, 0.32, 0.5], [3.75, 12, 0.16, 0.35]],
    comp: { timbre: 'boss', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.42], [2.5, 0.25, 0.42], [3.5, 0.25, 0.42]], pad: [0, 3.8, 0.18] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 2, 1, 2, 0, 2, 3, 2, 0, 2, 1, 2, 3, 2, 1, 0], octave: 24, gain: 0.075, durSec: 0.11 },
    synth: { bassWave: 'sawtooth', bassCutoff: 960, bassQ: 7, bassSub: 0.3, chordTimbre: 'boss', delayTime: 0.21, delayFeedback: 0.2, delayWet: 0.15, drive: 0.55 },
    voice: { toneOpp: 'boss', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.18, gainPlayer: 0.2, gainGuide: 0.05 },
    meows: [[0, 0.5], [4, 3.5], [10, 1.75], [16, 3.5], [22, 2.5], [27, 1]],
    story: STORY.barsik_boss,
  },

  /* ==================== ПРОДОЛЖЕНИЕ: ШАУРМА-ФЕСТ ==================== */
  {
    id: 'fedor', order: 6, title: 'Утренний двор', genre: 'Дворовый блюз', bpm: 108, bars: 28,
    opponent: { id: 'fedor', name: 'Фёдор Дворников', role: 'Дворник-блюзмен' },
    blurb: 'Город просыпается, а метла дворника уже отбивает блюзовый ритм.',
    place: 'ДВОР НА УЛИЦЕ ЛАВАШНОЙ • 06:00',
    palette: PALS2.fedor,
    chords: [ch('A2', 'm7'), ch('A2', 'm7'), ch('D3', 'm7'), ch('D3', 'm7'), ch('A2', 'm7'), ch('E3', '7'), ch('D3', 'm7'), ch('A2', 'm7')],
    finalChord: ch('A2', 'm7'),
    structure: [['none', PZ, 2], ['opp', PA, 4], ['player', PZ, 2], ['opp', PS, 2], ['player', PS, 2], ['trade', PR, 4], ['player', PZ, 2], ['alternate', PD, 4], ['opp', PS, 2], ['player', PD, 2], ['player', PE, 2]],
    drums: { kick: [0, 6, 8, 14], snare: [4, 12], clap: [], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [6, 14] },
    bass: [[0, 0, 0.55, 0.5], [1.5, 7, 0.35, 0.4], [2, 12, 0.45, 0.48], [3.5, 10, 0.3, 0.36]],
    comp: { timbre: 'jazz', pattern: [[0, 1.8, 0.34], [2, 1.7, 0.32]], pad: [0, 3.8, 0.12] },
    synth: { bassWave: 'triangle', bassCutoff: 520, bassQ: 2, bassSub: 0.35, chordTimbre: 'jazz', delayTime: 0.32, delayFeedback: 0.18, delayWet: 0.14, drive: 0.02 },
    voice: { toneOpp: 'jazz', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.fedor,
  },

  {
    id: 'rosa', order: 7, title: 'Гонка с доставкой', genre: 'Электропоп', bpm: 132, bars: 30,
    opponent: { id: 'rosa', name: 'Роза Скороходова', role: 'Велокурьерка' },
    blurb: 'Розовый велосипед, термосумка и звонок, который попадает точно в долю.',
    place: 'ВЕЛОДОРОЖКА • ШАУРМА-ФЕСТ',
    palette: PALS2.rosa,
    chords: [ch('F#3', 'm'), ch('D3', 'M'), ch('A3', 'M'), ch('E3', 'M'), ch('F#3', 'm'), ch('D3', 'M'), ch('B3', 'm'), ch('C#3', '7')],
    finalChord: ch('F#3', 'm'),
    structure: [['none', PZ, 2], ['opp', PV, 3], ['player', PZ, 2], ['trade', PW, 4], ['opp', PH, 2], ['player', PH, 2], ['alternate', PW, 4], ['player', PZ, 2], ['trade', PV, 4], ['opp', PI, 2], ['player', PW, 3]],
    drums: { kick: [0, 4, 8, 10, 12], snare: [], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [10] },
    bass: [[0, 0, 0.25, 0.48], [0.75, 12, 0.2, 0.34], [1.5, 7, 0.2, 0.34], [2, 0, 0.25, 0.48], [2.5, 7, 0.2, 0.34], [3, 12, 0.2, 0.34], [3.5, 7, 0.2, 0.34]],
    comp: { timbre: 'synthwave', pattern: [[0, 0.4, 0.36], [1, 0.4, 0.34], [2, 0.4, 0.36], [3, 0.4, 0.34]] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 3, 1, 2, 3, 0, 2, 1], octave: 24, gain: 0.09, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 980, bassQ: 6, bassSub: 0.18, chordTimbre: 'synthwave', delayTime: 0.18, delayFeedback: 0.24, delayWet: 0.18, drive: 0.12 },
    voice: { toneOpp: 'pop', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.rosa,
  },

  {
    id: 'sansan', order: 8, title: 'Кухня на сто персон', genre: 'Диско', bpm: 124, bars: 30,
    opponent: { id: 'sansan', name: 'Сан Саныч Борщов', role: 'Шеф-повар старой школы' },
    blurb: 'Десять сковородок, один повар и диско-бит, под который жарятся даже котлеты.',
    place: 'КУХНЯ ФЕСТИВАЛЯ • РАЗДАЧА',
    palette: PALS2.sansan,
    chords: [ch('D3', 'm'), ch('G3', 'm'), ch('A3', '7'), ch('D3', 'm'), ch('Bb2', 'M'), ch('G3', 'm'), ch('A3', '7'), ch('D3', 'm')],
    finalChord: ch('D3', 'm'),
    structure: [['none', PA, 2], ['opp', PB, 4], ['player', PZ, 2], ['trade', PC, 2], ['opp', PD, 2], ['player', PD, 2], ['alternate', PH, 4], ['player', PZ, 2], ['opp', PJ, 2], ['trade', PD, 4], ['player', PJ, 4]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.45, 0.52], [1, 7, 0.3, 0.42], [2, 0, 0.45, 0.52], [3, 5, 0.35, 0.42]],
    comp: { timbre: 'disco', pattern: [[0.5, 0.35, 0.42], [1.5, 0.35, 0.4], [2.5, 0.35, 0.42], [3.5, 0.35, 0.4]], pad: [0, 3.6, 0.15] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 1, 2, 3, 2, 1, 0, 1], octave: 24, gain: 0.09, durSec: 0.14 },
    synth: { bassWave: 'sawtooth', bassCutoff: 780, bassQ: 4, bassSub: 0.28, chordTimbre: 'disco', delayTime: 0.26, delayFeedback: 0.18, delayWet: 0.12, drive: 0.08 },
    voice: { toneOpp: 'host', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.sansan,
  },

  {
    id: 'kesha', order: 9, title: 'Птичий рынок', genre: 'Хип-хоп', bpm: 96, bars: 32,
    opponent: { id: 'kesha', name: 'Кеша Пернатый', role: 'Попугай-рэпер' },
    blurb: 'Между мешками с перцем и шафраном качается попугай, который слышал всё.',
    place: 'ПТИЧИЙ РЫНОК • СПЕЦИИ',
    palette: PALS2.kesha,
    chords: [ch('C3', 'm7'), ch('C3', 'm7'), ch('Ab2', 'M'), ch('Bb2', 'M'), ch('C3', 'm7'), ch('Eb3', 'M'), ch('Ab2', 'M'), ch('G3', '7')],
    finalChord: ch('C3', 'm7'),
    structure: [['none', PZ, 2], ['opp', PC, 4], ['player', PZ, 2], ['opp', PS, 2], ['player', PS, 2], ['trade', PW, 4], ['player', PZ, 2], ['opp', PR, 2], ['alternate', PD, 4], ['trade', PW, 4], ['player', PR, 4]],
    drums: { kick: [0, 7, 10], snare: [4, 12], clap: [12], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [14] },
    bass: [[0, 0, 0.7, 0.55], [2, 7, 0.45, 0.45], [3, 10, 0.35, 0.4]],
    comp: { timbre: 'funk', pattern: [[1.5, 0.6, 0.34], [3.5, 0.4, 0.32]] },
    synth: { bassWave: 'sawtooth', bassCutoff: 560, bassQ: 5, bassSub: 0.4, chordTimbre: 'funk', delayTime: 0.3, delayFeedback: 0.16, delayWet: 0.1, drive: 0.04 },
    voice: { toneOpp: 'parrot', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.14, gainPlayer: 0.18, gainGuide: 0.042 },
    zaps: [[1, 2.5], [8, 1.25], [15, 3.5], [24, 0.5], [30, 2.5]],
    story: STORY.kesha,
  },

  {
    id: 'gyuzel', order: 10, title: 'Колесо обозрения', genre: 'Тропикал-хаус', bpm: 118, bars: 32,
    opponent: { id: 'gyuzel', name: 'Мадам Гюзель', role: 'Гадалка с колеса обозрения' },
    blurb: 'На самом верху колеса гадалка видит в хрустальном шаре шаурму и твою судьбу.',
    place: 'КОЛЕСО ОБОЗРЕНИЯ • ВЫСОТА 40 М',
    palette: PALS2.gyuzel,
    chords: [ch('E3', 'm'), ch('C3', 'M'), ch('G3', 'M'), ch('D3', 'M'), ch('E3', 'm'), ch('A3', 'm'), ch('C3', 'M'), ch('B3', '7')],
    finalChord: ch('E3', 'm'),
    structure: [['none', PZ, 2], ['opp', PA, 2], ['player', PZ, 2], ['trade', PC, 2], ['opp', PS, 2], ['player', PS, 2], ['alternate', PV, 4], ['player', PZ, 4], ['opp', PR, 2], ['trade', PV, 4], ['player', PR, 4], ['player', PZ, 2]],
    drums: { kick: [0, 8], snare: [], clap: [4, 12], hatClosed: [1, 3, 5, 7, 9, 11, 13, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.5, 0.45], [1, 7, 0.3, 0.38], [2, 0, 0.5, 0.45], [3, 5, 0.3, 0.38]],
    comp: { timbre: 'house', pattern: [[0, 1.6, 0.34], [2, 1.6, 0.34]], pad: [0, 3.8, 0.18] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 3, 1, 2, 0, 3, 1], octave: 24, gain: 0.08, durSec: 0.16 },
    synth: { bassWave: 'sine', bassCutoff: 760, bassQ: 3, bassSub: 0.3, chordTimbre: 'house', delayTime: 0.32, delayFeedback: 0.28, delayWet: 0.22, drive: 0.05 },
    voice: { toneOpp: 'reggae', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.gyuzel,
  },

  {
    id: 'shaverma3000', order: 11, title: 'Автоматическая кухня', genre: 'Техно', bpm: 140, bars: 34,
    opponent: { id: 'shaverma3000', name: 'Шаверма-3000', role: 'Робот-повар' },
    blurb: 'Конвейер не останавливается, а робот не прощает сбоев в ритме.',
    place: 'ФАБРИКА-КУХНЯ • ЦЕХ №3',
    palette: PALS2.robot,
    chords: [ch('A2', 'm'), ch('A2', 'm'), ch('F2', 'M'), ch('G2', 'M'), ch('A2', 'm'), ch('A2', 'm'), ch('C3', 'M'), ch('E3', '7')],
    finalChord: ch('A2', 'm'),
    structure: [['none', PZ, 2], ['opp', PA, 4], ['player', PZ, 2], ['opp', PB, 2], ['player', PB, 2], ['trade', PC, 4], ['opp', PD, 2], ['player', PD, 2], ['alternate', PH, 4], ['player', PZ, 2], ['trade', PQ, 4], ['player', PP, 2], ['opp', PQ, 2]],
    drums: { kick: [0, 2, 4, 8, 10, 12, 14], snare: [], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [6, 14] },
    bass: [[0, 0, 0.2, 0.52], [0.5, 12, 0.16, 0.36], [1, 0, 0.16, 0.36], [1.5, 12, 0.16, 0.36], [2, 0, 0.2, 0.52], [2.5, 12, 0.16, 0.36], [3, 7, 0.16, 0.36], [3.5, 12, 0.16, 0.36], [3.75, 12, 0.1, 0.28]],
    comp: { timbre: 'house', pattern: [[0.25, 0.2, 0.38], [1.25, 0.2, 0.36], [2.25, 0.2, 0.38], [3.25, 0.2, 0.36]] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 2, 1, 2, 0, 2, 3, 2, 0, 2, 1, 2, 3, 2, 1, 0], octave: 24, gain: 0.075, durSec: 0.09 },
    synth: { bassWave: 'square', bassCutoff: 1100, bassQ: 8, bassSub: 0.18, chordTimbre: 'house', delayTime: 0.2, delayFeedback: 0.24, delayWet: 0.14, drive: 0.14 },
    voice: { toneOpp: 'robot', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    zaps: [[0, 1.5], [8, 2.25], [16, 1.75], [24, 3.25], [32, 1.5]],
    story: STORY.shaverma3000,
  },

  {
    id: 'gosha', order: 12, title: 'Сирена и саксофон', genre: 'Джаз-степ', bpm: 152, bars: 34,
    opponent: { id: 'gosha', name: 'Гоша Искров', role: 'Пожарный-саксофонист' },
    blurb: 'Пожарная часть, где вместо сирены звучит саксофон, а ритм тушит любой пожар.',
    place: 'ПОЖАРНАЯ ЧАСТЬ • СИРЕНА',
    palette: PALS2.gosha,
    chords: [ch('B2', 'm7'), ch('E3', '7'), ch('A2', 'm7'), ch('D3', '7'), ch('G2', 'M'), ch('C3', 'M'), ch('F#3', 'm7'), ch('B2', '7')],
    finalChord: ch('E3', 'm7'),
    structure: [['none', PZ, 2], ['opp', PS, 4], ['player', PZ, 2], ['alternate', PR, 4], ['opp', PD, 2], ['player', PD, 2], ['trade', PX, 4], ['player', PZ, 2], ['opp', PE, 2], ['player', PE, 2], ['trade', PR, 4], ['player', PX, 4]],
    drums: { kick: [0, 6, 8, 14], snare: [4, 12], clap: [], hatClosed: [0, 3, 4, 7, 8, 11, 12, 15], hatOpen: [6, 14] },
    bass: [[0, 0, 0.45, 0.48], [1.5, 7, 0.25, 0.36], [2, 0, 0.3, 0.42], [3, 3, 0.3, 0.38], [3.5, 5, 0.3, 0.36]],
    comp: { timbre: 'jazz', pattern: [[0.75, 0.45, 0.36], [1.75, 0.45, 0.34], [2.75, 0.45, 0.36], [3.75, 0.2, 0.32]] },
    synth: { bassWave: 'triangle', bassCutoff: 620, bassQ: 2.5, bassSub: 0.32, chordTimbre: 'jazz', delayTime: 0.28, delayFeedback: 0.22, delayWet: 0.14, drive: 0.03 },
    voice: { toneOpp: 'jazz', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.gosha,
  },

  {
    id: 'snezhana', order: 13, title: 'Подиум', genre: 'Евробит', bpm: 160, bars: 36,
    opponent: { id: 'snezhana', name: 'Снежана Блёстка', role: 'Поп-дива' },
    blurb: 'Главный подиум торгового центра, софиты, блёстки и очень быстрый евробит.',
    place: 'ТОРГОВЫЙ ЦЕНТР • ГЛАВНЫЙ ПОДИУМ',
    palette: PALS2.snezhana,
    chords: [ch('B3', 'm'), ch('G3', 'M'), ch('D3', 'M'), ch('A3', 'M'), ch('B3', 'm'), ch('G3', 'M'), ch('E3', 'm'), ch('F#3', '7')],
    finalChord: ch('B3', 'm'),
    structure: [['none', PA, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PW, 2], ['opp', PV, 2], ['player', PV, 2], ['alternate', PT, 4], ['player', PZ, 2], ['opp', PJ, 2], ['trade', PW, 4], ['player', PJ, 4], ['player', PT, 2], ['player', PW, 4]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.22, 0.5], [0.5, 0, 0.2, 0.4], [1, 12, 0.2, 0.38], [1.5, 7, 0.2, 0.38], [2, 0, 0.22, 0.5], [2.5, 0, 0.2, 0.4], [3, 12, 0.2, 0.38], [3.5, 7, 0.2, 0.38]],
    comp: { timbre: 'synthwave', pattern: [[0.25, 0.2, 0.4], [0.75, 0.2, 0.38], [1.25, 0.2, 0.4], [1.75, 0.2, 0.38], [2.25, 0.2, 0.4], [2.75, 0.2, 0.38], [3.25, 0.2, 0.4], [3.75, 0.2, 0.38]], pad: [0, 3.6, 0.14] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.09, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 1100, bassQ: 7, bassSub: 0.18, chordTimbre: 'synthwave', delayTime: 0.19, delayFeedback: 0.26, delayWet: 0.2, drive: 0.16 },
    voice: { toneOpp: 'pop', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    zaps: [[2, 1.25], [10, 3.5], [18, 0.5], [26, 2.25], [34, 1.5]],
    story: STORY.snezhana,
  },

  {
    id: 'miron', order: 14, title: 'Набережная', genre: 'Регги-рейв', bpm: 104, bars: 36,
    opponent: { id: 'miron', name: 'Дядя Мирон', role: 'Рыбак с синтезатором' },
    blurb: 'Закат, удочка и рыба, которая клюёт строго на слабую долю.',
    place: 'НАБЕРЕЖНАЯ • ЗАКАТ',
    palette: PALS2.miron,
    chords: [ch('A3', 'm'), ch('D3', 'M'), ch('A3', 'm'), ch('E3', '7'), ch('A3', 'm'), ch('D3', 'M'), ch('C3', 'M'), ch('E3', '7')],
    finalChord: ch('A3', 'm'),
    structure: [['none', PZ, 2], ['opp', PS, 4], ['player', PZ, 2], ['trade', PR, 4], ['opp', PV, 2], ['player', PV, 2], ['alternate', PW, 4], ['player', PZ, 4], ['opp', PD, 2], ['player', PD, 2], ['trade', PR, 4], ['player', PW, 4]],
    drums: { kick: [0, 8], snare: [4, 12], clap: [], hatClosed: [2, 6, 10, 14], hatOpen: [6, 14] },
    bass: [[0, 7, 0.35, 0.45], [1, 0, 0.5, 0.5], [2, 7, 0.35, 0.45], [3, 0, 0.5, 0.5]],
    comp: { timbre: 'funk', pattern: [[0.5, 0.35, 0.38], [1.5, 0.35, 0.36], [2.5, 0.35, 0.38], [3.5, 0.35, 0.36]], pad: [0, 3.8, 0.14] },
    pluck: { steps: [0.5, 1.5, 2.5, 3.5], order: [0, 2, 1, 3], octave: 24, gain: 0.09, durSec: 0.18 },
    synth: { bassWave: 'triangle', bassCutoff: 700, bassQ: 3, bassSub: 0.35, chordTimbre: 'funk', delayTime: 0.34, delayFeedback: 0.24, delayWet: 0.2, drive: 0.03 },
    voice: { toneOpp: 'reggae', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.miron,
  },

  {
    id: 'bublik', order: 15, title: 'Марш-брейк', genre: 'Брейкбит-марш', bpm: 140, bars: 38,
    opponent: { id: 'bublik', name: 'Пёс Бублик', role: 'Барабанщик-марш-брейк' },
    blurb: 'На площади барабанного марша пёс с палочками не прощает сбитого шага.',
    place: 'ПЛОЩАДЬ БАРАБАННОГО МАРША',
    palette: PALS2.bublik,
    chords: [ch('E3', 'm'), ch('G3', 'M'), ch('D3', 'M'), ch('A3', 'M'), ch('E3', 'm'), ch('C3', 'M'), ch('D3', 'M'), ch('B3', '7')],
    finalChord: ch('E3', 'm'),
    structure: [['none', PA, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PJ, 2], ['player', PJ, 2], ['alternate', PT, 4], ['player', PZ, 2], ['opp', PL, 2], ['trade', PX, 4], ['player', PL, 4], ['player', PT, 2], ['player', PJ, 4]],
    drums: { kick: [0, 6, 8, 10, 14], snare: [4, 12, 15], clap: [], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [10] },
    bass: [[0, 0, 0.35, 0.5], [1, 0, 0.25, 0.4], [2, 7, 0.35, 0.48], [3, 5, 0.25, 0.4]],
    comp: { timbre: 'rock', pattern: [[0, 0.4, 0.38], [1, 0.4, 0.36], [2, 0.4, 0.38], [3, 0.4, 0.36]] },
    synth: { bassWave: 'sawtooth', bassCutoff: 760, bassQ: 5, bassSub: 0.22, chordTimbre: 'rock', delayTime: 0.2, delayFeedback: 0.16, delayWet: 0.1, drive: 0.18 },
    voice: { toneOpp: 'boss', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.bublik,
  },

  {
    id: 'rokko', order: 16, title: 'Лайм и лёд', genre: 'Латин-фьюжн', bpm: 128, bars: 36,
    opponent: { id: 'rokko', name: 'Рокко Бутылкин', role: 'Шеф-бармен-жонглёр' },
    blurb: 'Бар «Лайм»: бутылки звенят в ритм, а шейкер не знает остановок.',
    place: 'БАР «ЛАЙМ» • ЖОНГЛЁРСКАЯ СТОЙКА',
    palette: PALS2.rokko,
    chords: [ch('D3', 'm'), ch('G3', 'M'), ch('A3', 'M'), ch('D3', 'm'), ch('Bb2', 'M'), ch('F3', 'M'), ch('C3', 'M'), ch('A3', '7')],
    finalChord: ch('D3', 'm'),
    structure: [['none', PA, 2], ['opp', PR, 4], ['player', PZ, 2], ['trade', PW, 4], ['opp', PV, 2], ['player', PV, 2], ['alternate', PX, 4], ['player', PZ, 2], ['opp', PS, 2], ['trade', PW, 4], ['player', PS, 4], ['player', PX, 4]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.4, 0.5], [0.75, 7, 0.25, 0.4], [1.5, 12, 0.25, 0.42], [2, 0, 0.4, 0.5], [2.75, 7, 0.25, 0.4], [3.5, 12, 0.25, 0.42]],
    comp: { timbre: 'jazz', pattern: [[0.5, 0.3, 0.4], [1.5, 0.3, 0.38], [2.5, 0.3, 0.4], [3.5, 0.3, 0.38]] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.08, durSec: 0.14 },
    synth: { bassWave: 'triangle', bassCutoff: 820, bassQ: 4, bassSub: 0.2, chordTimbre: 'jazz', delayTime: 0.26, delayFeedback: 0.2, delayWet: 0.14, drive: 0.06 },
    voice: { toneOpp: 'host', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    clangs: [[1, 2.5], [9, 1.25], [17, 3.5], [25, 0.5], [33, 2.25]],
    story: STORY.rokko,
  },

  {
    id: 'larisa', order: 17, title: 'Ария соуса', genre: 'Опера-техно', bpm: 136, bars: 42,
    opponent: { id: 'larisa', name: 'Лариса Диез', role: 'Оперная прима' },
    blurb: 'Театр «Лаваш»: веер, верхняя нота и техно-оркестр за сценой.',
    place: 'ТЕАТР «ЛАВАШ» • ГЛАВНАЯ СЦЕНА',
    palette: PALS2.larisa,
    chords: [ch('D3', 'm'), ch('Bb2', 'M'), ch('F3', 'M'), ch('C3', 'M'), ch('D3', 'm'), ch('G3', 'm'), ch('Bb2', 'M'), ch('A3', '7')],
    finalChord: ch('D3', 'm'),
    structure: [['none', PZ, 2], ['opp', PE, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PP, 2], ['player', PP, 2], ['alternate', PQ, 4], ['player', PZ, 2], ['opp', PN, 2], ['player', PN, 2], ['trade', PX, 4], ['player', PP, 6], ['player', PQ, 6]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.3, 0.52], [0.5, 12, 0.22, 0.4], [1, 7, 0.24, 0.36], [1.5, 12, 0.22, 0.4], [2, 0, 0.3, 0.52], [2.5, 12, 0.22, 0.4], [3, 7, 0.24, 0.36], [3.5, 12, 0.24, 0.4]],
    comp: { timbre: 'epic', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.6, 0.18] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.085, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 960, bassQ: 8, bassSub: 0.22, chordTimbre: 'epic', delayTime: 0.2, delayFeedback: 0.22, delayWet: 0.16, drive: 0.16 },
    voice: { toneOpp: 'opera', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    story: STORY.larisa,
  },

  {
    id: 'grom', order: 18, title: 'Последний рывок', genre: 'Спортивный рейв', bpm: 150, bars: 44,
    opponent: { id: 'grom', name: 'Тренер Гром', role: 'Физрук стадиона' },
    blurb: 'Финишная прямая стадиона «Шаурма-Арена»: свисток, секундомер и три круга по ритму.',
    place: 'СТАДИОН «ШАУРМА-АРЕНА» • ФИНИШ',
    palette: PALS2.grom,
    chords: [ch('A3', 'm'), ch('C3', 'M'), ch('D3', 'M'), ch('E3', 'M'), ch('A3', 'm'), ch('F3', 'M'), ch('D3', 'M'), ch('E3', '7')],
    finalChord: ch('A3', 'm'),
    structure: [['none', PA, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PV, 2], ['player', PV, 2], ['alternate', PT, 4], ['player', PZ, 2], ['opp', PL, 2], ['trade', PX, 4], ['player', PL, 4], ['player', PT, 4], ['trade', PX, 4], ['player', PV, 4]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.3, 0.52], [0.5, 12, 0.22, 0.4], [1, 7, 0.24, 0.36], [1.5, 12, 0.22, 0.4], [2, 0, 0.3, 0.52], [2.5, 12, 0.22, 0.4], [3, 7, 0.24, 0.36], [3.5, 12, 0.24, 0.4]],
    comp: { timbre: 'epic', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.6, 0.16] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.085, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 980, bassQ: 7, bassSub: 0.24, chordTimbre: 'epic', delayTime: 0.21, delayFeedback: 0.22, delayWet: 0.16, drive: 0.18 },
    voice: { toneOpp: 'host', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    clangs: [[2, 1.25], [10, 3.5], [18, 0.5], [26, 2.25], [34, 1.5]],
    story: STORY.grom,
  },

  {
    id: 'korianr', order: 19, title: 'Формула соуса', genre: 'Кислотный брейкбит', bpm: 150, bars: 46,
    opponent: { id: 'korianr', name: 'Профессор Кориандр', role: 'Химик-парфюмер' },
    blurb: 'Лаборатория вкуса на минус первом этаже: пробирки, фиолетовый пар и формула идеального соуса.',
    place: 'ЛАБОРАТОРИЯ ВКУСА • ЭТАЖ -1',
    palette: PALS2.korianr,
    chords: [ch('C3', 'm'), ch('Ab2', 'M'), ch('Eb3', 'M'), ch('Bb2', 'M'), ch('C3', 'm'), ch('F3', 'm'), ch('Ab2', 'M'), ch('G3', '7')],
    finalChord: ch('C3', 'm'),
    structure: [['none', PA, 2], ['opp', PV, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PP, 2], ['player', PP, 2], ['alternate', PR, 4], ['player', PZ, 2], ['opp', PS, 2], ['player', PS, 2], ['trade', PX, 4], ['player', PP, 8], ['player', PQ, 8]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.25, 0.5], [0.5, 0, 0.18, 0.36], [1, 7, 0.2, 0.36], [1.5, 12, 0.2, 0.38], [2, 0, 0.25, 0.5], [2.5, 12, 0.18, 0.36], [3, 7, 0.2, 0.36], [3.5, 10, 0.18, 0.34], [3.75, 12, 0.12, 0.3]],
    comp: { timbre: 'house', pattern: [[0.5, 0.22, 0.42], [1.5, 0.22, 0.4], [2.5, 0.22, 0.42], [3.5, 0.22, 0.4]], pad: [0, 3.6, 0.16] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 1, 2, 3, 2, 1, 0, 2, 1, 2, 3, 2, 0, 1, 3, 2], octave: 24, gain: 0.08, durSec: 0.1 },
    synth: { bassWave: 'sawtooth', bassCutoff: 960, bassQ: 8, bassSub: 0.24, chordTimbre: 'house', delayTime: 0.23, delayFeedback: 0.26, delayWet: 0.2, drive: 0.12 },
    voice: { toneOpp: 'robot', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    zaps: [[1, 1.25], [7, 3.5], [13, 0.75], [19, 2.25], [25, 1.25], [31, 3.5], [37, 0.5]],
    story: STORY.korianr,
  },

  {
    id: 'mayor', order: 20, title: 'Золотой лаваш', genre: 'Гимн-рейв', bpm: 160, bars: 50,
    opponent: { id: 'mayor', name: 'Мэр Аристарх Лавашев', role: 'Главный дегустатор' },
    blurb: 'Ратуша Шаурмограда, Золотой лаваш на подушке и финальный гимн всего города.',
    place: 'РАТУША ШАУРМОГРАДА • ЗОЛОТОЙ ЛАВАШ',
    palette: PALS2.mayor,
    chords: [ch('F3', 'm'), ch('Db3', 'M'), ch('Ab3', 'M'), ch('Eb3', 'M'), ch('F3', 'm'), ch('Db3', 'M'), ch('Bb3', 'm'), ch('C3', '7')],
    finalChord: ch('F3', 'm'),
    structure: [['none', PA, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PV, 2], ['player', PV, 2], ['alternate', PT, 4], ['player', PZ, 2], ['opp', PL, 2], ['trade', PX, 4], ['player', PL, 4], ['player', PT, 6], ['player', PX, 6], ['player', PV, 6]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.3, 0.54], [0.5, 12, 0.22, 0.42], [1, 7, 0.24, 0.38], [1.5, 12, 0.22, 0.42], [2, 0, 0.3, 0.54], [2.5, 12, 0.22, 0.42], [3, 7, 0.24, 0.38], [3.5, 12, 0.24, 0.42], [3.75, 12, 0.14, 0.34]],
    comp: { timbre: 'epic', pattern: [[0.5, 0.25, 0.44], [1.5, 0.25, 0.42], [2.5, 0.25, 0.44], [3.5, 0.25, 0.42]], pad: [0, 3.6, 0.18] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.08, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 1000, bassQ: 8, bassSub: 0.26, chordTimbre: 'epic', delayTime: 0.2, delayFeedback: 0.24, delayWet: 0.18, drive: 0.2, trim: 0.94 },
    voice: { toneOpp: 'host', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    zaps: [[0, 0.5], [10, 2.5], [20, 1.5], [30, 3.25], [40, 1.5]],
    story: STORY.mayor,
  },

  {
    id: 'tram', order: 21, title: 'Ночной трамвай', genre: 'Трамвай-свинг', bpm: 118, bars: 34,
    opponent: { id: 'baton', name: 'Капитан Батон', role: 'Дирижёр ночного трамвая' },
    blurb: 'Последний трамвай едет через спящий город, а капитан Батон дирижирует пассажирами и звонками.',
    place: 'НОЧНОЙ ТРАМВАЙ №7 • ДЕПО',
    palette: PALS2.baton,
    chords: [ch('A2', 'm7'), ch('D3', '7'), ch('G3', 'M'), ch('C3', 'M'), ch('F3', 'M'), ch('D3', 'm7'), ch('E3', '7'), ch('A2', 'm7')],
    finalChord: ch('A2', 'm7'),
    structure: [['none', PZ, 2], ['opp', PA, 4], ['player', PZ, 2], ['trade', PS, 4], ['opp', PD, 2], ['player', PD, 2], ['alternate', PR, 4], ['player', PZ, 2], ['opp', PV, 2], ['player', PV, 2], ['trade', PW, 4], ['player', PQ, 4]],
    drums: { kick: [0, 6, 8, 14], snare: [4, 12], clap: [], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [6, 14] },
    bass: [[0, 0, 0.5, 0.5], [1.5, 7, 0.3, 0.38], [2, 12, 0.35, 0.42], [3.5, 10, 0.28, 0.36]],
    comp: { timbre: 'jazz', pattern: [[0, 0.4, 0.34], [1, 0.4, 0.32], [2, 0.4, 0.34], [3, 0.4, 0.32]], pad: [0, 3.6, 0.12] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.075, durSec: 0.13 },
    synth: { bassWave: 'triangle', bassCutoff: 640, bassQ: 3, bassSub: 0.32, chordTimbre: 'jazz', delayTime: 0.28, delayFeedback: 0.22, delayWet: 0.16, drive: 0.04 },
    voice: { toneOpp: 'baton', tonePlayer: 'hero', opp: 7, player: 14, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    clangs: [[1, 2.5], [9, 1.25], [17, 3.5], [25, 0.5], [33, 2.25]],
    story: STORY.tram,
  },

  {
    id: 'passage', order: 22, title: 'Подземный переход', genre: 'Шансон-рейв', bpm: 134, bars: 38,
    opponent: { id: 'klasha', name: 'Тётя Клаша', role: 'Звезда подземного перехода' },
    blurb: 'В переходе у метро горят гирлянды, а тётя Клаша поёт так, что эхо само отбивает бит.',
    place: 'ПОДЗЕМНЫЙ ПЕРЕХОД • У МЕТРО',
    palette: PALS2.klasha,
    chords: [ch('B2', 'm'), ch('G2', 'M'), ch('D3', 'M'), ch('A2', 'M'), ch('B2', 'm'), ch('E3', 'm'), ch('G2', 'M'), ch('F#2', '7')],
    finalChord: ch('B2', 'm'),
    structure: [['none', PZ, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PW, 4], ['opp', PJ, 2], ['player', PJ, 2], ['alternate', PX, 4], ['player', PZ, 2], ['opp', PH, 2], ['player', PH, 2], ['trade', PW, 4], ['player', PJ, 4], ['player', PT, 4]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [6, 14] },
    bass: [[0, 0, 0.3, 0.5], [0.5, 12, 0.2, 0.36], [1, 7, 0.22, 0.36], [1.5, 12, 0.2, 0.36], [2, 0, 0.3, 0.5], [2.5, 12, 0.2, 0.36], [3, 7, 0.22, 0.36], [3.5, 12, 0.2, 0.36]],
    comp: { timbre: 'disco', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.6, 0.14] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 3, 1, 2, 0, 3, 1], octave: 24, gain: 0.08, durSec: 0.12 },
    synth: { bassWave: 'sawtooth', bassCutoff: 900, bassQ: 6, bassSub: 0.24, chordTimbre: 'disco', delayTime: 0.23, delayFeedback: 0.22, delayWet: 0.16, drive: 0.1 },
    voice: { toneOpp: 'klasha', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    zaps: [[1, 1.5], [9, 2.5], [17, 0.75], [25, 3.0], [33, 1.25]],
    story: STORY.passage,
  },

  {
    id: 'cheese', order: 23, title: 'Сырный рейв', genre: 'Диско-рейв', bpm: 156, bars: 42,
    opponent: { id: 'cheddar', name: 'Барон Чеддер', role: 'Сырный магнат' },
    blurb: 'В сырном замке зреет золотая корка, а барон Чеддер устраивает рейв на всю округу.',
    place: 'СЫРНЫЙ ЗАМОК • ЗОЛОТОЙ ПОДВАЛ',
    palette: PALS2.cheddar,
    chords: [ch('G2', 'm'), ch('Eb3', 'M'), ch('Bb2', 'M'), ch('F3', 'M'), ch('G2', 'm'), ch('C3', 'm'), ch('Eb3', 'M'), ch('D3', '7')],
    finalChord: ch('G2', 'm'),
    structure: [['none', PZ, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PL, 2], ['player', PL, 2], ['alternate', PT, 4], ['player', PZ, 2], ['opp', PQ, 2], ['player', PQ, 2], ['trade', PX, 4], ['player', PP, 6], ['player', PL, 4], ['player', PT, 2]],
    drums: { kick: [0, 2, 4, 8, 10, 12, 14], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.25, 0.54], [0.5, 12, 0.2, 0.4], [1, 7, 0.2, 0.38], [1.5, 12, 0.2, 0.4], [2, 0, 0.25, 0.54], [2.5, 12, 0.2, 0.4], [3, 7, 0.2, 0.38], [3.5, 12, 0.24, 0.42]],
    comp: { timbre: 'epic', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.6, 0.18] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 2, 1, 2, 0, 2, 3, 2, 0, 2, 1, 2, 3, 2, 1, 0], octave: 24, gain: 0.075, durSec: 0.1 },
    synth: { bassWave: 'sawtooth', bassCutoff: 1020, bassQ: 7, bassSub: 0.24, chordTimbre: 'epic', delayTime: 0.2, delayFeedback: 0.24, delayWet: 0.18, drive: 0.2, trim: 0.94 },
    voice: { toneOpp: 'cheddar', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    clangs: [[2, 1.25], [10, 3.5], [18, 0.5], [26, 2.25], [34, 1.5], [40, 2.75]],
    story: STORY.cheese,
  },

  {
    id: 'bonus', order: 24, title: 'Бис!', genre: 'Хардкор-рейв', bpm: 190, bars: 44, bonus: true,
    opponent: { id: 'barsik_boss', name: 'Кот-Император Барсик', role: 'Владыка бисов' },
    blurb: 'Бонус-трек для тех, кто взял ранг S в финале. Император возвращается на бис!',
    place: 'ТРОННЫЙ ЗАЛ ДРОП-БИТА • НА БИС',
    palette: PALETTES.barsik_boss,
    chords: [ch('C3', 'm'), ch('Ab2', 'M'), ch('Eb3', 'M'), ch('Bb2', 'M'), ch('C3', 'm'), ch('Ab2', 'M'), ch('F3', 'm'), ch('G3', '7')],
    finalChord: ch('C3', 'm'),
    structure: [['none', PM, 2], ['opp', PM, 4], ['player', PM, 4], ['opp', PP, 2], ['player', PP, 2], ['trade', PM, 2], ['opp', PQ, 2], ['player', PQ, 2], ['alternate', PM, 2], ['player', PP, 2], ['alternate', PM, 2], ['player', PQ, 2], ['alternate', PM, 2], ['player', PP, 2], ['player', PQ, 2], ['alternate', PM, 2], ['player', PP, 2], ['player', PQ, 2], ['alternate', PM, 2], ['player', PQ, 2]],
    drums: { kick: [0, 2, 4, 8, 10, 12, 14], snare: [4, 12, 15], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.25, 0.54], [0.5, 0, 0.2, 0.4], [1, 0, 0.2, 0.4], [1.5, 0, 0.2, 0.4], [2, 0, 0.25, 0.54], [2.5, 0, 0.2, 0.4], [3, 0, 0.2, 0.4], [3.5, 12, 0.24, 0.44], [3.75, 12, 0.14, 0.34]],
    comp: { timbre: 'boss', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.42], [2.5, 0.25, 0.42], [3.5, 0.25, 0.42]], pad: [0, 3.6, 0.18] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 2, 1, 2, 0, 2, 3, 2, 0, 2, 1, 2, 3, 2, 1, 0], octave: 24, gain: 0.075, durSec: 0.11 },
    synth: { bassWave: 'sawtooth', bassCutoff: 1050, bassQ: 8, bassSub: 0.26, chordTimbre: 'boss', delayTime: 0.2, delayFeedback: 0.22, delayWet: 0.16, drive: 0.24, trim: 0.92 },
    voice: { toneOpp: 'boss', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    meows: [[0, 0.5], [8, 3.5], [16, 1.75], [24, 3.5], [32, 2.5], [40, 1.5], [43, 1]],
    story: STORY.bonus,
  },

  /* ==================== БЛОК ПОСЛЕ БИСА ==================== */
  {
    id: 'mayak', order: 25, title: 'Маяк зовёт', genre: 'Балтийский синт-бит', bpm: 124, bars: 38, extra: true,
    opponent: { id: 'mayak', name: 'Смотритель Егор', role: 'Хранитель маяка' },
    blurb: 'На скале горит маяк, а смотритель Егор ловит лучом ритм волн и зовёт всех на ночной баттл.',
    place: 'МАЯК НА СКАЛЕ • ПОСЛЕДНИЙ ЛУЧ',
    palette: PALS2.mayak,
    chords: [ch('D3', 'm'), ch('Bb2', 'M'), ch('F3', 'M'), ch('C3', 'M'), ch('D3', 'm'), ch('G3', 'm'), ch('Bb2', 'M'), ch('A3', '7')],
    finalChord: ch('D3', 'm'),
    structure: [['none', PZ, 2], ['opp', PA, 4], ['player', PZ, 2], ['trade', PW, 4], ['opp', PJ, 2], ['player', PJ, 2], ['alternate', PV, 4], ['player', PZ, 2], ['opp', PS, 2], ['player', PS, 2], ['trade', PW, 4], ['player', PX, 4], ['player', PJ, 4]],
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.3, 0.5], [0.5, 12, 0.2, 0.36], [1, 7, 0.22, 0.36], [1.5, 12, 0.2, 0.36], [2, 0, 0.3, 0.5], [2.5, 12, 0.2, 0.36], [3, 7, 0.22, 0.36], [3.5, 12, 0.2, 0.36]],
    comp: { timbre: 'synthwave', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.6, 0.16] },
    pluck: { steps: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], order: [0, 2, 1, 3, 2, 0, 3, 1], octave: 24, gain: 0.08, durSec: 0.13 },
    synth: { bassWave: 'sawtooth', bassCutoff: 900, bassQ: 6, bassSub: 0.24, chordTimbre: 'synthwave', delayTime: 0.24, delayFeedback: 0.24, delayWet: 0.18, drive: 0.1 },
    voice: { toneOpp: 'mayak', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    clangs: [[2, 1.5], [10, 3.25], [18, 0.75], [26, 2.5], [34, 1.25]],
    story: STORY.mayak,
  },

  {
    id: 'banya', order: 26, title: 'Банный бит', genre: 'Банный техно-рэп', bpm: 140, bars: 42, extra: true,
    opponent: { id: 'banya', name: 'Банщик Степан', role: 'Царь банного пара' },
    blurb: 'В парной жарко, веники хлещут в такт, а банщик Степан греет публику техно-битом.',
    place: 'БАНЯ №1 • ПАРНОЕ ОТДЕЛЕНИЕ',
    palette: PALS2.banya,
    chords: [ch('E3', 'm'), ch('G3', 'M'), ch('D3', 'M'), ch('A3', 'M'), ch('E3', 'm'), ch('C3', 'M'), ch('D3', 'M'), ch('B3', '7')],
    finalChord: ch('E3', 'm'),
    structure: [['none', PZ, 2], ['opp', PT, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PL, 2], ['player', PL, 2], ['alternate', PT, 4], ['player', PZ, 2], ['opp', PQ, 2], ['player', PQ, 2], ['trade', PX, 4], ['player', PP, 4], ['player', PV, 4], ['player', PJ, 4]],
    drums: { kick: [0, 4, 8, 12, 14], snare: [4, 12], clap: [], hatClosed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatOpen: [6, 14] },
    bass: [[0, 0, 0.25, 0.52], [0.5, 12, 0.2, 0.38], [1, 7, 0.2, 0.38], [1.5, 12, 0.2, 0.38], [2, 0, 0.25, 0.52], [2.5, 12, 0.2, 0.38], [3, 7, 0.2, 0.38], [3.5, 10, 0.22, 0.4]],
    comp: { timbre: 'house', pattern: [[0.5, 0.25, 0.42], [1.5, 0.25, 0.4], [2.5, 0.25, 0.42], [3.5, 0.25, 0.4]], pad: [0, 3.6, 0.14] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 2, 1, 2, 0, 2, 3, 2, 0, 2, 1, 2, 3, 2, 1, 0], octave: 24, gain: 0.075, durSec: 0.1 },
    synth: { bassWave: 'square', bassCutoff: 980, bassQ: 7, bassSub: 0.2, chordTimbre: 'house', delayTime: 0.21, delayFeedback: 0.22, delayWet: 0.15, drive: 0.14 },
    voice: { toneOpp: 'banya', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    clangs: [[1, 2.0], [9, 1.25], [17, 3.5], [25, 0.5], [33, 2.5], [39, 1.25]],
    story: STORY.banya,
  },

  {
    id: 'fonar', order: 27, title: 'Праздник фонарей', genre: 'Восточный драм-н-бейс', bpm: 152, bars: 42, extra: true,
    opponent: { id: 'fonar', name: 'Мастер Фонарь', role: 'Художник ночных фонарей' },
    blurb: 'Аллея фонарей светится до утра, а мастер Фонарь зажигает их точно в ритм своего драм-н-бейса.',
    place: 'АЛЛЕЯ ФОНАРЕЙ • НОЧНОЙ ПРАЗДНИК',
    palette: PALS2.fonar,
    chords: [ch('A2', 'm'), ch('F2', 'M'), ch('C3', 'M'), ch('G2', 'M'), ch('A2', 'm'), ch('D3', 'm'), ch('F2', 'M'), ch('E3', '7')],
    finalChord: ch('A2', 'm'),
    structure: [['none', PZ, 2], ['opp', PV, 4], ['player', PZ, 2], ['trade', PX, 4], ['opp', PP, 2], ['player', PP, 2], ['alternate', PR, 4], ['player', PZ, 2], ['opp', PQ, 2], ['player', PQ, 2], ['trade', PX, 4], ['player', PL, 4], ['player', PT, 4], ['player', PQ, 4]],
    drums: { kick: [0, 3, 8, 10, 14], snare: [4, 12, 15], clap: [], hatClosed: [0, 2, 4, 6, 8, 10, 12, 14], hatOpen: [2, 6, 10, 14] },
    bass: [[0, 0, 0.3, 0.52], [0.75, 12, 0.2, 0.36], [1.5, 7, 0.22, 0.38], [2, 0, 0.3, 0.52], [2.75, 12, 0.2, 0.36], [3.5, 10, 0.22, 0.38]],
    comp: { timbre: 'boss', pattern: [[0.5, 0.22, 0.42], [1.5, 0.22, 0.4], [2.5, 0.22, 0.42], [3.5, 0.22, 0.4]], pad: [0, 3.6, 0.16] },
    pluck: { steps: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], order: [0, 1, 2, 3, 2, 1, 0, 2, 1, 2, 3, 2, 0, 1, 3, 2], octave: 24, gain: 0.075, durSec: 0.1 },
    synth: { bassWave: 'sawtooth', bassCutoff: 960, bassQ: 8, bassSub: 0.24, chordTimbre: 'boss', delayTime: 0.2, delayFeedback: 0.24, delayWet: 0.16, drive: 0.16 },
    voice: { toneOpp: 'fonar', tonePlayer: 'hero', opp: 12, player: 19, gainOpp: 0.15, gainPlayer: 0.18, gainGuide: 0.04 },
    zaps: [[1, 1.5], [7, 3.5], [13, 0.75], [19, 2.25], [25, 1.25], [31, 3.5], [37, 0.5], [41, 2.5]],
    story: STORY.fonar,
  },
];

/* ============================== СБОРКА ПЕСНИ ============================== */
export function getSong(id) {
  return SONGS.find((s) => s.id === id) || SONGS[0];
}

const TYPE_PRIORITY = {
  click: 0, crash: 1, kick: 1, snare: 1, clap: 1, hatClosed: 1, hatOpen: 1,
  bass: 2, chord: 2, pad: 2, pluck: 2, voice: 3, meow: 4, clang: 4, zap: 4,
};

const compileCache = new Map();

/** Собирает события музыки и списки стрелок для выбранной сложности. */
export function compileSong(song, difficultyId = 'medium', speed = 1) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.medium;
  const sp = Math.max(0.4, Math.min(1.3, Number(speed) || 1));
  const cacheKey = song.id + ':' + diff.id + ':' + sp.toFixed(3);
  if (compileCache.has(cacheKey)) return compileCache.get(cacheKey);

  const beatSec = (60 / song.bpm) / sp;
  const beatMs = beatSec * 1000;
  const bars = [];
  const groupStarts = [];
  let cursor = 0;
  song.structure.forEach(([role, pattern, count], gi) => {
    groupStarts.push({ bar: cursor, role, gi });
    for (let k = 0; k < count; k++) {
      bars.push({ bar: cursor + k, role, pattern, group: gi });
    }
    cursor += count;
  });
  if (cursor !== song.bars) {
    throw new Error(`Песня ${song.id}: структура даёт ${cursor} тактов вместо ${song.bars}`);
  }

  const events = [];
  const master = [];
  for (let i = 0; i < 4; i++) {
    events.push({ type: 'click', beat: -4 + i, gain: i === 0 ? 0.55 : 0.36, accent: i === 0 });
  }

  // Барабанные заливки в конце групп (перед сменой роли).
  const fillBars = new Set();
  for (let gi = 1; gi < groupStarts.length - 1; gi++) {
    if (groupStarts[gi + 1].bar - groupStarts[gi].bar >= 2) fillBars.add(groupStarts[gi + 1].bar - 1);
  }

  for (const info of bars) {
    const base = info.bar * 4;
    const chord = info.bar === song.bars - 1 && song.finalChord ? song.finalChord : song.chords[info.bar % song.chords.length];

    for (const key of ['kick', 'snare', 'clap', 'hatClosed', 'hatOpen']) {
      for (const step of song.drums[key] || []) {
        let gain = 1;
        if (key === 'hatClosed' && step % 2 === 1) gain = 0.55;
        if (key === 'hatOpen' && step % 4 !== 2) gain = 0.7;
        events.push({ type: key, beat: base + step * 0.25, gain });
      }
    }
    if (fillBars.has(info.bar)) {
      events.push({ type: 'snare', beat: base + 3.25, gain: 0.5, fill: true });
      events.push({ type: 'snare', beat: base + 3.5, gain: 0.65, fill: true });
      events.push({ type: 'snare', beat: base + 3.75, gain: 0.8, fill: true });
    }

    for (const [off, semi, durBeats, gain] of song.bass) {
      events.push({
        type: 'bass', beat: base + off, midi: chord.root - 12 + semi,
        durSec: durBeats * beatSec, gain,
        bright: off % 1 === 0.5 && (song.id === 'zina' || song.id === 'barsik_boss'),
      });
    }

    const comp = song.comp;
    for (const [off, durBeats, gain] of comp.pattern) {
      events.push({
        type: 'chord', beat: base + off, durSec: durBeats * beatSec, gain,
        notes: chord.tones.map((t) => chord.root + t), timbre: comp.timbre,
      });
    }
    if (comp.pad) {
      events.push({
        type: 'pad', beat: base, durSec: comp.pad[1] * beatSec, gain: comp.pad[2],
        notes: chord.tones.map((t) => chord.root + t), timbre: comp.timbre,
      });
    }

    if (song.pluck) {
      const { steps, order, octave, gain, durSec } = song.pluck;
      steps.forEach((step, i) => {
        const tone = chord.tones[order[i % order.length] % chord.tones.length];
        events.push({ type: 'pluck', beat: base + step, midi: chord.root + octave + tone, gain, durSec });
      });
    }

    if (info.role !== 'none') {
      info.pattern.forEach((tok, idx) => {
        let owner;
        if (info.role === 'opp' || info.role === 'player') owner = info.role;
        else if (info.role === 'trade') owner = tok.off < 2 ? 'opp' : 'player';
        else if (info.role === 'alternate') owner = idx % 2 === 0 ? 'opp' : 'player';
        else throw new Error('Неизвестная роль такта: ' + info.role);

        const guide = owner === 'player';
        const pitch = chord.root + chord.tones[tok.dir] + (owner === 'opp' ? song.voice.opp : song.voice.player);
        const beat = base + tok.off;
        master.push({
          beat, timeMs: beat * beatMs, dirIndex: tok.dir, dir: DIRS[tok.dir],
          tier: tok.tier, owner, pitch, bar: info.bar,
        });
        events.push({
          type: 'voice', beat, midi: pitch,
          durSec: Math.min(guide ? 0.22 : 0.27, beatSec * (guide ? 0.42 : 0.52)),
          gain: guide ? song.voice.gainGuide : song.voice.gainOpp,
          tone: guide ? song.voice.tonePlayer : song.voice.toneOpp, guide,
        });
      });
    }
  }

  // Тарелки на старте групп.
  for (const g of groupStarts) {
    if (g.role === 'none' && g.bar !== 0) continue;
    events.push({ type: 'crash', beat: g.bar * 4, gain: g.bar === 0 ? 1 : 0.72 });
  }
  for (const [bar, beat] of song.meows || []) events.push({ type: 'meow', beat: bar * 4 + beat, gain: 1 });
  for (const [bar, beat] of song.clangs || []) events.push({ type: 'clang', beat: bar * 4 + beat, gain: 1 });
  for (const [bar, beat] of song.zaps || []) events.push({ type: 'zap', beat: bar * 4 + beat, gain: 1 });

  events.sort((a, b) => a.beat - b.beat || (TYPE_PRIORITY[a.type] ?? 9) - (TYPE_PRIORITY[b.type] ?? 9));

  const visible = master
    .filter((n) => n.tier <= diff.maxTier)
    .sort((a, b) => a.timeMs - b.timeMs || a.dirIndex - b.dirIndex);
  let pid = 0;
  let oid = 0;
  const playerNotes = visible.filter((n) => n.owner === 'player').map((n) => ({ ...n, id: 'p' + pid++ }));
  const oppNotes = visible.filter((n) => n.owner === 'opp').map((n) => ({ ...n, id: 'o' + oid++ }));

  const compiled = {
    song, difficulty: diff, beatSec, beatMs, totalBeats: song.bars * 4, speed: sp,
    durationMs: song.bars * 4 * beatMs + 700, tailMs: 700, countInBeats: 4,
    events, playerNotes, oppNotes, masterCount: master.length,
    playerCount: playerNotes.length, oppCount: oppNotes.length, startBar: 0,
  };
  compileCache.set(cacheKey, compiled);
  return compiled;
}

/** Вырезает участок с такта startBar (для «Повторить участок»). */
export function sliceCompiled(compiled, startBar) {
  const bar = Math.max(0, Math.min(compiled.song.bars - 1, Math.floor(startBar || 0)));
  if (bar <= 0) return compiled;
  const startBeat = bar * 4;
  const shiftNote = (n) => ({ ...n, timeMs: n.timeMs - startBeat * compiled.beatMs, bar: n.bar - bar });
  const clicks = [-4, -3, -2, -1].map((b, i) => ({ type: 'click', beat: b, gain: i === 0 ? 0.55 : 0.36, accent: i === 0 }));
  const events = [...clicks, ...compiled.events
    .filter((e) => e.beat >= startBeat - 1e-6)
    .map((e) => ({ ...e, beat: e.beat - startBeat }))]
    .sort((a, b) => a.beat - b.beat || (TYPE_PRIORITY[a.type] ?? 9) - (TYPE_PRIORITY[b.type] ?? 9));
  const playerNotes = compiled.playerNotes.filter((n) => n.bar >= bar).map(shiftNote);
  const oppNotes = compiled.oppNotes.filter((n) => n.bar >= bar).map(shiftNote);
  const totalBeats = compiled.totalBeats - startBeat;
  return {
    ...compiled,
    events, playerNotes, oppNotes,
    playerCount: playerNotes.length, oppCount: oppNotes.length,
    totalBeats, startBar: bar,
    durationMs: totalBeats * compiled.beatMs + compiled.tailMs,
  };
}




