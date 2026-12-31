// Шаурма Бит — главный модуль: экраны, диалоги, игровой цикл и результаты.
import { SONGS, getSong, compileSong, sliceCompiled, DIFFICULTIES, DIFFICULTY_ORDER } from './songs.js';
import { ENDING, COMIC } from './story.js';
import { characterSvg } from './characters.js';
import { AudioEngine } from './audio.js';
import {
  sceneBg, themeStyle, arrowSvg, esc, formatScore, formatTime, formatPercent, lockSvg,
} from './ui.js';

const stage = document.getElementById('stage');
const STORAGE_KEY = 'shaurma-beat-progress-v1';
const START_HP = 70;
const MAIN_SONG_COUNT = SONGS.filter((s) => !s.bonus && !s.extra).length;
const BONUS_BLOCK_START = SONGS.findIndex((s) => s.extra);
const FINAL_INDEX = Math.max(0, SONGS.findIndex((s) => s.id === 'mayor'));
const MOD_LABELS = { mirror: 'Зеркало', fast: 'Ускорение +10%', noHints: 'Без подсказок' };
const SKINS = [
  { id: 'classic', name: 'Классика', price: 0, desc: 'Фирменная бирюзовая толстовка с шаурмой.' },
  { id: 'chef', name: 'Фартук повара', price: 40, desc: 'Белый фартук и поварской колпак — как у Сан Саныча.' },
  { id: 'courier', name: 'Куртка курьера', price: 80, desc: 'Жёлтая куртка и розовая сумка для доставки.' },
  { id: 'taster', name: 'Костюм дегустатора', price: 120, desc: 'Бордовый костюм, золотые очки и бабочка.' },
];
const ACHIEVEMENTS = [
  { id: 'first', title: 'Первая победа', desc: 'Выиграй первую песню.' },
  { id: 'combo50', title: 'Комбо 50', desc: 'Собери комбо из 50 нот.' },
  { id: 'combo100', title: 'Комбо 100', desc: 'Собери комбо из 100 нот.' },
  { id: 'nomiss', title: 'Чисто и ровно', desc: 'Пройди песню без единого промаха.' },
  { id: 'rankS', title: 'Высший класс', desc: 'Получи ранг S.' },
  { id: 'score50k', title: 'Пятьдесят тысяч', desc: 'Набери 50 000 очков за одну песню.' },
  { id: 'half', title: 'Половина фестиваля', desc: 'Победи в 10 песнях.' },
  { id: 'all', title: 'Все соперники повержены', desc: 'Победи во всех песнях фестиваля.' },
  { id: 'mix5', title: 'Микс-марафонец', desc: 'Пройди 5 песен подряд в бесконечном миксе.' },
  { id: 'bonus', title: 'На бис!', desc: 'Пройди бонус-песню.' },
];
const KEY_TO_DIR = {
  ArrowLeft: 'left', KeyA: 'left', ArrowDown: 'down', KeyS: 'down',
  ArrowUp: 'up', KeyW: 'up', ArrowRight: 'right', KeyD: 'right',
};
const KEY_BY_KEY = {
  arrowleft: 'left', a: 'left', arrowdown: 'down', s: 'down',
  arrowup: 'up', w: 'up', arrowright: 'right', d: 'right',
};
const KEY_HINTS = { left: ['A', '←'], down: ['S', '↓'], up: ['W', '↑'], right: ['D', '→'] };
const COL_X = [41.825, 47.275, 52.725, 58.175];
const COL_COLOR = ['#ff4fd8', '#22e3ff', '#7dff4f', '#ff5454'];
// Координаты нот внутри .lane-notes (отсчёт от внутренней области дорожки).
const LANE_INNER_LEFT = 36.66;
const LANE_GEO = {
  opp: { startRel: 0, receptorRel: 12.18 },
  player: { startRel: 14.98, receptorRel: 2.9 },
  burstY: { opp: 21.94, player: 33.26 },
};
const DIFF_COLORS = { easy: '#7dff8a', medium: '#ffd447', hard: '#ff5f7e' };
const MENU_PALETTE = {
  bgA: '#160a45', bgB: '#4a116d', bgC: '#a72b7a', accent: '#ffd447',
  accent2: '#22e6c9', floor: '#0d0628', glow: '#ff5fa2', lane: '#1b0d4a',
};

/* ---------- состояние ---------- */
function defaultProgress() {
  return {
    unlocked: 1, wins: {}, best: {}, finalSeen: false,
    history: {}, achievements: {}, points: 0,
    skin: 'classic', skins: ['classic'], bonusUnlocked: false, comicSeen: false, mixBest: 0,
  };
}

function loadProgress() {
  const base = defaultProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    let unlocked = Number(p.unlocked) || 1;
    // Старое сохранение: после победы над Барсиком-Императором продолжение уже открыто.
    if (p.wins && p.wins.barsik_boss) unlocked = Math.max(unlocked, 6);
    // Старое сохранение: после победы над мэром открыты новые песни после финала.
    if (p.wins && p.wins.mayor) unlocked = Math.max(unlocked, 21);
    const best = p.best && typeof p.best === 'object' ? p.best : {};
    const wins = p.wins && typeof p.wins === 'object' ? p.wins : {};
    const skins = Array.isArray(p.skins) ? p.skins.filter((id) => SKINS.some((s) => s.id === id)) : [];
    if (!skins.includes('classic')) skins.unshift('classic');
    const skin = SKINS.some((s) => s.id === p.skin) && skins.includes(p.skin) ? p.skin : 'classic';
    let points = Number(p.points);
    if (!Number.isFinite(points) || points < 0) {
      // Старым игрокам начисляем очки за лучшие результаты.
      points = Object.values(best).reduce((sum, b) => sum + Math.floor((b && b.score ? b.score : 0) / 100), 0);
    }
    const bonusUnlocked = !!p.bonusUnlocked || ['easy', 'medium', 'hard'].some((d) => best['mayor:' + d] && best['mayor:' + d].rank === 'S');
    return {
      ...base,
      unlocked: Math.max(1, Math.min(MAIN_SONG_COUNT, unlocked)),
      wins, best,
      finalSeen: !!p.finalSeen,
      history: p.history && typeof p.history === 'object' ? p.history : {},
      achievements: p.achievements && typeof p.achievements === 'object' ? p.achievements : {},
      points, skin, skins, bonusUnlocked,
      comicSeen: !!p.comicSeen,
      mixBest: Math.max(0, Number(p.mixBest) || 0),
    };
  } catch (err) {
    return base;
  }
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(app.progress)); } catch (err) { /* играбельно и без сохранения */ }
}

function isUnlocked(index) {
  const song = SONGS[index];
  if (!song) return false;
  if (song.bonus || song.extra) return !!app.progress.bonusUnlocked;
  return index < app.progress.unlocked || !!app.progress.wins[song.id];
}

function songTimeMs() {
  return app.audio.getSongTimeMs() - (app.audio.offsetMs || 0);
}

function buildStartOpts(extra = {}) {
  const speed = (app.training ? app.trainingSpeed : 1) * (app.mods.fast ? 1.1 : 1);
  return { training: app.training, speed, mods: { ...app.mods }, ...extra };
}

function unlockAchievement(id) {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def || app.progress.achievements[id]) return null;
  app.progress.achievements[id] = Date.now();
  return def;
}

const app = {
  screen: 'menu',
  selectedSong: 0,
  difficulty: 'medium',
  progress: loadProgress(),
  dialogue: null,
  game: null,
  result: null,
  audio: new AudioEngine(),
  pendingStart: null,
  rafId: 0,
  toastTimer: null,
  training: false,
  trainingSpeed: 1,
  mods: { mirror: false, fast: false, noHints: false },
  runOpts: {},
  mix: null,
  mixTimer: null,
  mixNext: null,
  comic: null,
};

// Реакция на любое изменение состояния звука (прервали вкладку, система забрала звук и т.п.).
app.audio.onStateChange = () => {
  syncAudioUI();
  const g = app.game;
  if (app.audio.ctx && app.audio.ctx.state !== 'running' && g && app.screen === 'game'
      && !g.paused && !g.finished && !g.ending && !app.audio.intentionalPause) {
    // Звук пропал посреди песни — ставим игру на паузу, чтобы не играть в тишине.
    togglePause(true);
  }
};

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function songDurationSec(song) { return Math.round((song.bars * 4 * 60) / song.bpm + 0.7); }
function difficultyOf(id) { return DIFFICULTIES[id] || DIFFICULTIES.medium; }

function ensureAudioFromGesture() {
  try {
    app.audio.unlock().then(() => { syncAudioUI(); }).catch(() => { syncAudioUI(); });
  } catch (err) { /* покажем кнопку «Включить звук» при старте песни */ }
  syncAudioUI();
}

function uiTick(freq = 680) {
  try { app.audio.uiTick(freq, 0.045); } catch (err) { /* ignore */ }
}

/* ---------- звук: регулятор громкости, mute и явная кнопка включения ---------- */
const SOUND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4z" fill="currentColor"/><path d="M15.2 8.6a4.7 4.7 0 0 1 0 6.8M17.8 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MUTE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4z" fill="currentColor"/><path d="M15.4 9.2l5.2 5.6M20.6 9.2l-5.2 5.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

function audioControlsHtml({ big = false, dock = false } = {}) {
  const { volume, muted, offsetMs } = app.audio;
  const pct = Math.round(volume * 100);
  const label = muted ? 'Включить звук' : 'Выключить звук';
  const calibPct = Math.round(((offsetMs + 150) / 300) * 100);
  const calibText = (offsetMs > 0 ? '+' : '') + offsetMs + ' мс';
  return `<div class="audio-controls ${dock ? 'audio-dock' : ''} ${big ? 'audio-big' : ''} ${muted ? 'is-muted' : ''}" data-audio-controls>
    ${big ? '<span class="audio-title">ЗВУК</span>' : ''}
    <button type="button" class="audio-btn" data-action="toggle-mute" aria-pressed="${muted}" aria-label="${label}" title="${label} (M)">${muted ? MUTE_SVG : SOUND_SVG}</button>
    <input class="audio-slider" type="range" min="0" max="100" step="5" value="${pct}" style="--audio-fill:${pct}%" data-audio-volume aria-label="Громкость" title="Громкость">
    <span class="audio-val" data-audio-val>${muted ? 'выкл' : pct + '%'}</span>
    <button type="button" class="audio-unlock-btn" data-action="enable-sound" hidden>Включить звук</button>
    ${big ? `<div class="calib-row" data-calib-row>
      <span class="calib-label" title="Если ноты приходят раньше звука — увеличь значение, если позже — уменьши">Задержка звука</span>
      <input class="calib-slider" type="range" min="-150" max="150" step="5" value="${offsetMs}" style="--audio-fill:${calibPct}%" data-calib aria-label="Задержка звука в миллисекундах" title="Калибровка звука">
      <span class="audio-val calib-val" data-calib-val>${calibText}</span>
    </div>` : ''}
  </div>`;
}

function audioIsBlocked() {
  return !!(app.audio.ctx && app.audio.ctx.state !== 'running');
}

function syncAudioUI() {
  const { volume, muted } = app.audio;
  const pct = Math.round(volume * 100);
  const blocked = audioIsBlocked();
  document.querySelectorAll('[data-audio-volume]').forEach((el) => {
    if (document.activeElement !== el) el.value = String(pct);
    el.style.setProperty('--audio-fill', pct + '%');
    el.disabled = false;
  });
  document.querySelectorAll('[data-audio-val]').forEach((el) => { el.textContent = muted ? 'выкл' : pct + '%'; });
  document.querySelectorAll('[data-audio-controls]').forEach((el) => { el.classList.toggle('is-muted', muted); });
  document.querySelectorAll('[data-action="toggle-mute"]').forEach((btn) => {
    const label = muted ? 'Включить звук' : 'Выключить звук';
    btn.setAttribute('aria-pressed', String(muted));
    btn.setAttribute('aria-label', label);
    btn.title = label + ' (M)';
    btn.innerHTML = muted ? MUTE_SVG : SOUND_SVG;
  });
  document.querySelectorAll('.audio-unlock-btn').forEach((btn) => { if (btn.closest('#audio-gate')) return; btn.hidden = !blocked; });
  const offsetMs = app.audio.offsetMs || 0;
  const calibPct = Math.round(((offsetMs + 150) / 300) * 100);
  const calibText = (offsetMs > 0 ? '+' : '') + offsetMs + ' мс';
  document.querySelectorAll('[data-calib]').forEach((el) => {
    if (document.activeElement !== el) el.value = String(offsetMs);
    el.style.setProperty('--audio-fill', calibPct + '%');
  });
  document.querySelectorAll('[data-calib-val]').forEach((el) => { el.textContent = calibText; });
}

function renderStage(html) {
  stage.innerHTML = html;
  syncAudioUI();
}

function showAudioGate() {
  hideAudioGate();
  const el = document.createElement('div');
  el.id = 'audio-gate';
  el.className = 'pause-overlay audio-gate show';
  el.innerHTML = `<div class="pause-card">
    <div class="kicker">ЗВУК ВЫКЛЮЧЕН</div>
    <h2>Браузер пока не дал включить звук</h2>
    <p class="audio-gate-note">Нажми «Включить звук» — без звука песня не начнётся. Если кнопка не помогает, проверь громкость вкладки и устройства.</p>
    <div class="pause-buttons">
      <button class="btn btn-primary btn-big" type="button" data-action="enable-sound">Включить звук</button>
      <button class="btn btn-ghost" type="button" data-action="audio-gate-cancel">Назад</button>
    </div>
  </div>`;
  stage.appendChild(el);
  syncAudioUI();
}

function hideAudioGate() {
  const el = document.getElementById('audio-gate');
  if (el) el.remove();
}

async function enableSoundFromGate() {
  const pending = app.pendingStart;
  const gate = document.getElementById('audio-gate');
  const btn = gate ? gate.querySelector('button[data-action="enable-sound"]') : null;
  if (btn) { btn.disabled = true; btn.textContent = 'Включаю…'; }
  const ok = await app.audio.unlock();
  syncAudioUI();
  if (ok) {
    hideAudioGate();
    app.pendingStart = null;
    if (pending) await startGame(pending.songIndex, pending.difficultyId, pending.vibe, pending.opts || {});
    return;
  }
  if (gate) {
    const note = gate.querySelector('.audio-gate-note');
    if (note) note.textContent = 'Звук всё ещё выключен. Проверь, не выключен ли звук вкладки или устройства, и нажми кнопку ещё раз.';
    if (btn) { btn.disabled = false; btn.textContent = 'Включить звук'; }
  }
}

function resumeIfInterrupted() {
  const g = app.game;
  if (!g || app.screen !== 'game' || g.paused || g.finished || g.ending || !app.audio.ctx) return;
  if (app.audio.ctx.state === 'running' || app.audio.intentionalPause) return;
  app.audio.unlock().then((ok) => {
    syncAudioUI();
    if (!ok && app.game === g && !g.finished && !g.paused) togglePause(true);
  }).catch(() => { syncAudioUI(); });
}

function showToast(message, ms = 2100) {
  let el = document.getElementById('toast');
  if (!el || el.parentElement !== stage) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    stage.appendChild(el);
  }
  el.textContent = message;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => { if (el) el.classList.remove('show'); }, ms);
}

function retriggerClass(el, cls, ms = 200) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  const key = '_timer_' + cls;
  if (el[key]) clearTimeout(el[key]);
  el[key] = setTimeout(() => { el.classList.remove(cls); }, ms);
}

/* ============================== МЕНЮ ============================== */
function renderMenu() {
  const winsCount = Object.values(app.progress.wins).filter(Boolean).length;
  app.screen = 'menu';
  app.dialogue = null;
  app.result = null;
  renderStage(`
  <section class="screen menu-screen" style="${themeStyle(MENU_PALETTE)}${''}">
    ${audioControlsHtml({ big: true, dock: true })}
    ${sceneBg()}
    <div class="menu-sun" aria-hidden="true"></div>
    <div class="menu-notes" aria-hidden="true">
      <span class="float-note n1">♪</span><span class="float-note n2">♫</span>
      <span class="float-note n3">♪</span><span class="float-note n4">♫</span><span class="float-note n5">♪</span>
    </div>
    <div class="menu-sticker s1">24/7</div>
    <div class="menu-sticker s2">ОСТРО!</div>
    <div class="menu-sticker s3">МЯУ-БИТ</div>
    <div class="menu-char opp" data-emo="idle" aria-hidden="true"><div class="char-bob">${characterSvg('barsik')}</div></div>
    <div class="menu-char hero" data-emo="joy" aria-hidden="true"><div class="char-bob">${characterSvg('timur', app.progress.skin)}</div></div>
    <div class="menu-content">
      <div class="logo-kicker">НОЧНАЯ СМЕНА • РИТМ-БАТТЛ</div>
      <h1 class="logo" aria-label="Шаурма Бит">
        <span class="logo-top">ШАУРМА</span>
        <span class="logo-bottom">БИТ</span>
      </h1>
      <p class="menu-tagline">Последняя шаурма достанется тому,<br>кто круче попадёт в такт.</p>
      <div class="menu-actions">
        <button class="btn btn-primary btn-big" data-action="start">ИГРАТЬ <span class="btn-ico">▶</span></button>
        <button class="btn btn-ghost" data-action="start-mix">БЕСКОНЕЧНЫЙ МИКС</button>
      </div>
      <div class="menu-extra">
        <button class="btn btn-ghost btn-small" data-action="open-wardrobe">ГАРДЕРОБ</button>
        <button class="btn btn-ghost btn-small" data-action="open-achievements">ДОСТИЖЕНИЯ</button>
      </div>
      <div class="menu-hint">
        <span class="hint-keys"><kbd>←</kbd><kbd>↓</kbd><kbd>↑</kbd><kbd>→</kbd> или <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>
        <span>— попадай в такт</span><span class="dot">•</span><span><kbd>Enter</kbd> — начать</span>
      </div>
    </div>
    <div class="menu-progress">Пройдено песен: <b>${winsCount} / ${SONGS.length}</b><span class="dot">•</span>Открыто: <b>${app.progress.unlocked} / ${MAIN_SONG_COUNT}</b><span class="dot">•</span>Очки стиля: <b>${app.progress.points}</b></div>
    <div class="menu-foot">${SONGS.length} песен • 3 сложности • весь звук синтезируется в браузере</div>
  </section>`);
}

/* ============================== ВЫБОР ПЕСНИ ============================== */
function songCard(song, i) {
  const unlocked = isUnlocked(i);
  const active = i === app.selectedSong;
  const won = !!app.progress.wins[song.id];
  const best = app.progress.best[`${song.id}:${app.difficulty}`];
  const status = !unlocked
    ? ((song.bonus || song.extra)
      ? `<span class="chip chip-lock">${lockSvg()} РАНГ S В ФИНАЛЕ</span>`
      : `<span class="chip chip-lock">${lockSvg()} ЗАКРЫТО</span>`)
    : won
      ? `<span class="chip chip-win">${song.bonus ? 'БОНУС ПРОЙДЕН' : song.extra ? 'ПРОЙДЕНО' : 'ПРОЙДЕНО'}${best ? ' • ' + best.rank : ''}</span>`
      : `<span class="chip chip-new">${song.bonus ? 'БОНУС' : song.extra ? 'ПОСЛЕ БИСА' : 'НОВАЯ'}</span>`;
  return `<button class="song-card ${active ? 'active' : ''} ${unlocked ? '' : 'locked'} ${won ? 'won' : ''}"
      data-action="select-song" data-index="${i}" aria-pressed="${active}"
      style="--card-accent:${song.palette.accent};--card-accent2:${song.palette.accent2};--card-bg:${song.palette.bgB};">
    <span class="card-num">${String(i + 1).padStart(2, '0')}</span>
    <span class="card-thumb">${characterSvg(song.opponent.id)}</span>
    <span class="card-main">
      <span class="card-title">${esc(song.title)}</span>
      <span class="card-sub">${esc(song.genre)} • ${song.bpm} BPM • ${formatTime(songDurationSec(song) * 1000)}</span>
      <span class="card-opp">${esc(song.opponent.name)} — ${esc(song.opponent.role)}</span>
    </span>
    <span class="card-right">${status}</span>
  </button>`;
}

function renderSelect() {
  const i = app.selectedSong;
  const song = SONGS[i];
  const diff = difficultyOf(app.difficulty);
  const unlocked = isUnlocked(i);
  const best = app.progress.best[`${song.id}:${app.difficulty}`];
  const bestText = best
    ? `Лучший результат: <b>${formatScore(best.score)}</b> • ранг <b>${best.rank}</b> • ${formatPercent(best.acc, 1)}${best.maxCombo ? ` • макс. комбо ×${best.maxCombo}` : ''}`
    : unlocked
      ? 'Рекорда пока нет — самое время его поставить.'
      : ((song.bonus || song.extra) ? 'Откроется за ранг S в финальной песне «Золотой лаваш».' : 'Победи в предыдущей песне, чтобы открыть эту сцену.');
  const hist = Array.isArray(app.progress.history[song.id]) ? app.progress.history[song.id].slice(0, 10) : [];
  const historyHtml = `<div class="detail-history"><div class="history-title">Последние забеги</div>${hist.length
    ? `<ul class="history-list">${hist.map((h) => `<li><span class="h-rank rank-${esc(h.rank || 'D')}">${esc(h.rank || '—')}</span><span class="h-score">${formatScore(h.score)}</span>      <span class="h-meta">${esc(difficultyOf(h.diff).label)} • ${h.win ? 'победа' : 'поражение'}${h.maxCombo ? ` • комбо ×${h.maxCombo}` : ''}${h.mods && h.mods.length ? ' • ' + esc(h.mods.join(', ')) : ''}</span></li>`).join('')}</ul>`
    : '<div class="history-empty">Пока ни одного забега.</div>'}</div>`;
  app.screen = 'select';
  renderStage(`
  <section class="screen select-screen" style="${themeStyle(song.palette)}">
    ${sceneBg()}
    <header class="select-head">
      <button class="btn btn-ghost btn-small" data-action="go-menu">← В меню</button>
      <div class="select-heading">
        <span class="kicker">НОЧНАЯ ПРОГРАММА</span>
        <h2>Выбери песню</h2>
      </div>
      <div class="diff-tabs" role="group" aria-label="Сложность">
        ${DIFFICULTY_ORDER.map((id) => `<button class="diff-tab ${id === app.difficulty ? 'active' : ''}" data-action="select-diff" data-diff="${id}" style="--tab-color:${DIFF_COLORS[id]}">${DIFFICULTIES[id].label}</button>`).join('')}
      </div>
      ${audioControlsHtml()}
    </header>
    <div class="select-body">
      <div class="song-list" role="list" aria-label="Список песен">
        ${SONGS.map((s, idx) => {
          const prev = SONGS[idx - 1];
          const blockHead = s.extra && !(prev && prev.extra)
            ? `<div class="song-block-head" role="presentation"><span>После биса — новые приключения</span></div>`
            : '';
          return blockHead + songCard(s, idx);
        }).join('')}
      </div>
      <aside class="song-detail" style="--detail-accent:${song.palette.accent};--detail-accent2:${song.palette.accent2};">
        <div class="detail-art" data-emo="idle">
          <div class="char-bob">${characterSvg(song.opponent.id)}</div>
        </div>
        <div class="detail-kicker">СОПЕРНИК</div>
        <h3 class="detail-name">${esc(song.opponent.name)}</h3>
        <div class="detail-role">${esc(song.opponent.role)}</div>
        <p class="detail-blurb">${esc(song.blurb)}</p>
        <div class="detail-meta">
          <span>${esc(song.genre)}</span><span>${song.bpm} BPM</span><span>${formatTime(songDurationSec(song) * 1000)}</span>
        </div>
        <div class="detail-diff"><b>${diff.label}:</b> ${esc(diff.desc)}</div>
        <div class="mode-block">
          <div class="mode-row" role="group" aria-label="Режим">
            <button class="mode-btn ${!app.training ? 'active' : ''}" data-action="set-mode" data-mode="normal">Обычный</button>
            <button class="mode-btn ${app.training ? 'active' : ''}" data-action="set-mode" data-mode="training">Тренировка</button>
          </div>
          ${app.training ? `<div class="speed-row"><span class="mode-label">Скорость:</span>${[100, 75, 50].map((sp) => `<button class="speed-btn ${Math.round(app.trainingSpeed * 100) === sp ? 'active' : ''}" data-action="set-speed" data-speed="${sp}">${sp}%</button>`).join('')}</div>` : ''}
          <div class="mods-row" role="group" aria-label="Модификаторы">
            ${Object.keys(MOD_LABELS).map((id) => `<button class="mod-btn ${app.mods[id] ? 'active' : ''}" data-action="toggle-mod" data-mod="${id}" aria-pressed="${!!app.mods[id]}">${MOD_LABELS[id]}</button>`).join('')}
          </div>
        </div>
        <div class="detail-actions">
          <button class="btn btn-primary btn-wide" data-action="start-dialogue" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? 'К диалогу →' : ((song.bonus || song.extra) ? 'Откроется за ранг S в финале' : 'Сначала победи предыдущую песню')}
          </button>
          <button class="btn btn-ghost btn-wide" data-action="start-battle" ${unlocked ? '' : 'disabled'}>Сразу в бой ▶</button>
        </div>
        <div class="detail-best">${bestText}</div>
        ${historyHtml}
      </aside>
    </div>
    <footer class="select-foot">
      <span class="select-keys">← → — песня <span class="dot">•</span> 1 2 3 — сложность <span class="dot">•</span> Enter — в диалог <span class="dot">•</span> Esc — в меню</span>
      <span class="select-count">Песня ${i + 1} из ${SONGS.length}</span>
    </footer>
  </section>`);
  const activeCard = stage.querySelector('.song-card.active');
  if (activeCard) activeCard.scrollIntoView({ block: 'nearest' });
}

/* ============================== ПЕРЕХОДЫ ============================== */
function haltGame() {
  if (app.rafId) cancelAnimationFrame(app.rafId);
  app.rafId = 0;
  app.audio.stopSong();
  app.game = null;
}

function goMenu() {
  haltGame();
  clearMixTimer();
  app.mix = null;
  app.mixNext = null;
  app.dialogue = null;
  app.comic = null;
  renderMenu();
}

function goSelect() {
  haltGame();
  clearMixTimer();
  app.mix = null;
  app.mixNext = null;
  app.dialogue = null;
  app.result = null;
  app.comic = null;
  renderSelect();
}

/* ============================== ДИАЛОГИ ============================== */
function startDialogue(songIndex, difficultyId = app.difficulty) {
  if (!isUnlocked(songIndex)) {
    showToast('Сначала победи в предыдущей песне!');
    return;
  }
  haltGame();
  app.selectedSong = songIndex;
  app.difficulty = difficultyId;
  app.result = null;
  app.dialogue = { idx: 0, mode: 'line', chosen: null, vibeTotal: 0 };
  app.screen = 'dialogue';
  renderDialogue();
}

function restartDialogue() {
  if (!app.dialogue) return;
  app.dialogue = { idx: 0, mode: 'line', chosen: null, vibeTotal: 0 };
  renderDialogue();
}

function speakerName(who, song) {
  if (who === 'hero') return 'Тимур';
  if (who === 'opp') return song.opponent.name;
  return 'Рассказчик';
}

function speakerColor(who, song) {
  if (who === 'hero') return '#22e6c9';
  if (who === 'opp') return song.palette.accent;
  return '#ffd447';
}

const READY_LINES = {
  barsik: 'Ты готов, Тимур? Барсик уже крутит вертушки и разминает хвост. Пора выходить на сцену!',
  tolya: 'Ты готов, Тимур? Толя надевает маску и проверяет, не искрит ли микрофон. Пора зажигать!',
  zina: 'Ты готов, Тимур? Зина разминает пальцы и меха. Соседи уже прячут тапки. Пора в бой!',
  xenon: 'Ты готов, Тимур? Ксенон включает третий глаз и настраивает антенны. Галактика смотрит!',
  barsik_boss: 'Ты готов, Тимур? Император ждёт. На кону последняя царская шаурма. Это финал!',
  tram: 'Ты готов, Тимур? Капитан Батон поднимает палочку. Трамвай отправляется точно по ритму!',
  passage: 'Ты готов, Тимур? Тётя Клаша уже у микрофона, а гирлянды мигают в такт. Пора петь!',
  cheese: 'Ты готов, Тимур? Барон Чеддер хлопает в ладоши. Сырный рейв начинается!',
  mayak: 'Ты готов, Тимур? Смотритель Егор поднимает фонарь. Маяк зовёт — держись за волну!',
  banya: 'Ты готов, Тимур? Банщик Степан хлопает веником. В парной становится по-настоящему жарко!',
  fonar: 'Ты готов, Тимур? Мастер Фонарь подбрасывает фонарик. Аллея вспыхивает в ожидании бита!',
};

function renderDialogue() {
  const d = app.dialogue;
  if (!d) return;
  app.screen = 'dialogue';
  const song = SONGS[app.selectedSong];
  const nodes = song.story.intro;
  const atEnd = d.idx >= nodes.length;
  let who = 'narrator';
  let displayName = '';
  let text = '';
  let oppEmo = 'idle';
  let heroEmo = 'idle';
  let oppActive = false;
  let heroActive = false;
  let controls = '';
  let hasChoices = false;
  const continueBtn = `<div class="dlg-next-row"><button class="btn btn-primary" data-action="dialogue-next">Дальше <span>→</span></button><button class="btn btn-ghost btn-small" data-action="dialogue-skip">Начать поединок ▶</button><span class="key-hint">Enter / Пробел</span></div>`;

  if (atEnd) {
    who = 'narrator';
    displayName = 'Шаурма-баттл';
    text = READY_LINES[song.id] || `Ты готов, Тимур? ${song.opponent.name} уже на сцене. Пора в бой!`;
    oppActive = true;
    heroActive = true;
    oppEmo = 'joy';
    heroEmo = 'joy';
    const bonus = d.vibeTotal > 0
      ? `<span class="vibe-note good">Зал уже на твоей стороне: +${d.vibeTotal} к настроению</span>`
      : `<span class="vibe-note">Зал пока нейтрален — всё решит песня</span>`;
    controls = `<div class="dlg-end-actions">${bonus}<div class="dlg-end-buttons"><button class="btn btn-primary btn-big" data-action="start-dialogue-game">В БОЙ! <span class="btn-ico">▶</span></button><button class="btn btn-ghost btn-small" data-action="dialogue-restart">Пройти заново</button></div></div>`;
  } else if (d.mode === 'reply' && d.chosen) {
    who = 'opp';
    displayName = song.opponent.name;
    text = d.chosen.reply;
    oppEmo = d.chosen.replyEmo || 'joy';
    oppActive = true;
    const vibe = d.chosen.vibe || 0;
    controls = `<div class="reply-foot"><span class="vibe-note ${vibe > 0 ? 'good' : ''}">${vibe > 0 ? `Зал оценил шутку: +${vibe} к настроению` : 'Зал пока нейтрален'}</span>${continueBtn}</div>`;
  } else {
    const node = nodes[d.idx];
    who = node.who;
    displayName = speakerName(who, song);
    text = node.text;
    oppActive = who === 'opp';
    heroActive = who === 'hero';
    if (who === 'opp') oppEmo = 'idle';
    if (who === 'hero') heroEmo = 'idle';
    if (node.choices) {
      hasChoices = true;
      controls = `<div class="choice-caption">Твой ответ:</div><div class="choices">${node.choices.map((c, i) => `<button class="choice-btn" data-action="dialogue-choice" data-choice="${i}"><span class="choice-num">${i + 1}</span><span class="choice-text">${esc(c.text)}</span></button>`).join('')}</div><span class="key-hint">Нажми 1 или 2 — соперник ответит по-своему</span>`;
    } else {
      controls = continueBtn;
    }
  }

  const color = speakerColor(who, song);
  renderStage(`
  <section class="screen dialogue-screen" style="${themeStyle(song.palette)}--beat-dur:${((60 / song.bpm) * 2).toFixed(3)}s;--speak-color:${color};">
    ${sceneBg()}
    <header class="dlg-top">
      <button class="btn btn-ghost btn-small" data-action="go-select">← Назад</button>
      <div class="dlg-title"><span class="kicker">ПЕРЕД ПЕСНЕЙ ${app.selectedSong + 1} ИЗ ${SONGS.length}</span><h2>${esc(song.title)}</h2></div>
      <div class="dlg-top-right"><span class="dlg-opp-chip">${esc(song.opponent.name)}</span>${audioControlsHtml()}<button class="btn btn-primary btn-small" data-action="dialogue-skip">Начать поединок ▶</button></div>
    </header>
    <div class="dlg-char opp ${oppActive ? 'active' : ''}" data-emo="${oppEmo}" aria-hidden="true"><div class="char-bob">${characterSvg(song.opponent.id)}</div></div>
    <div class="dlg-char hero ${heroActive ? 'active' : ''}" data-emo="${heroEmo}" aria-hidden="true"><div class="char-bob">${characterSvg('timur', app.progress.skin)}</div></div>
    <div class="dlg-bubble ${hasChoices ? 'has-choices' : ''}" data-action="dialogue-next" style="--speak-color:${color};" aria-live="polite">
      <div class="dlg-name">${esc(displayName)}</div>
      <p class="dlg-text">${esc(text)}</p>
      <div class="dlg-controls">${controls}</div>
    </div>
  </section>`);
}

function advanceDialogue() {
  const d = app.dialogue;
  if (!d) return;
  const nodes = SONGS[app.selectedSong].story.intro;
  if (d.idx >= nodes.length) return;
  if (d.mode !== 'reply' && nodes[d.idx].choices) return;
  if (d.mode === 'reply') {
    d.idx++;
    d.mode = 'line';
    d.chosen = null;
  } else {
    d.idx++;
  }
  uiTick(760);
  renderDialogue();
}

function chooseDialogue(index) {
  const d = app.dialogue;
  if (!d || d.mode === 'reply') return;
  const nodes = SONGS[app.selectedSong].story.intro;
  if (d.idx >= nodes.length) return;
  const node = nodes[d.idx];
  if (!node.choices) return;
  const choice = node.choices[index];
  if (!choice) return;
  d.chosen = { ...choice, replyEmo: choice.replyEmo || 'joy' };
  d.vibeTotal += choice.vibe || 0;
  d.mode = 'reply';
  uiTick(choice.vibe > 0 ? 980 : 620);
  renderDialogue();
}

/* ============================== ИГРОВОЙ ЭКРАН ============================== */
const DIR_ORDER = ['left', 'down', 'up', 'right'];
const JUDGE_LABEL = { perfect: 'PERFECT', good: 'GOOD', miss: 'MISS' };
const OPP_ACTION = {
  barsik: 'разминает лапы',
  tolya: 'проверяет электрод',
  zina: 'растягивает меха',
  xenon: 'шевелит щупальцами',
  barsik_boss: 'попирает трон',
};

function receptorsHtml(side) {
  return DIR_ORDER.map((dir) => `<div class="receptor" data-dir="${dir}" data-side="${side}"><span class="receptor-arrow">${arrowSvg(dir)}</span></div>`).join('');
}

function gameMarkup(game) {
  const s = game.song;
  const c = game.compiled;
  const style = `${themeStyle(s.palette)}--beat-dur:${((60 / s.bpm) * 2).toFixed(3)}s;--opp-color:${s.palette.accent};`;
  const tags = [];
  if (game.training) tags.push(`тренировка ${Math.round(game.speed * 100)}%`);
  if (game.mix) tags.push('микс');
  if (game.mods && game.mods.mirror) tags.push('зеркало');
  if (game.mods && game.mods.fast) tags.push('+10%');
  if (game.mods && game.mods.noHints) tags.push('без подсказок');
  if (game.sectionBar > 0) tags.push(`с такта ${game.sectionBar + 1}`);
  const extraSub = tags.length ? ' • ' + tags.join(' • ') : '';
  const screenCls = `screen game-screen ${game.training ? 'is-training' : ''} ${game.mix ? 'is-mix' : ''} ${game.mods && game.mods.noHints ? 'no-hints' : ''}`;
  return `
  <section class="${screenCls}" style="${style}">
    ${sceneBg()}
    <div class="stage-sign" aria-hidden="true">${esc(s.place)}</div>
    <div class="hud">
      <div class="hud-top">
        <div class="hud-opp">
          <span class="hud-dot"></span>
          <div><div class="hud-name">${esc(s.opponent.name)}</div><div class="hud-role">СОПЕРНИК • ${esc(s.genre)}</div></div>
        </div>
        <div class="hud-progress">
          <div class="progress-head"><span class="progress-song">${esc(s.title)}</span><span class="progress-time"><span id="time-cur">0:00</span> / ${formatTime(c.durationMs)}</span></div>
          <div class="progress-track"><div class="progress-fill" id="progress-fill"></div><div class="progress-knob" id="progress-knob"></div></div>
        </div>
        <div class="hud-score">
          <div><div class="score-label">СЧЁТ</div><div class="score-num" id="score-num">0</div></div>
          ${audioControlsHtml()}
          <button class="icon-btn" data-action="pause" aria-label="Пауза" title="Пауза (Esc)"><span></span><span></span></button>
        </div>
      </div>
      <div class="hud-mood" aria-label="Настроение зала">
        <div class="mood-head"><span>НАСТРОЕНИЕ ЗАЛА</span><span class="mood-diff">${DIFFICULTIES[game.diff].label.toUpperCase()}</span></div>
        <div class="mood-bar">
          <div class="mood-opp" id="mood-opp"></div>
          <div class="mood-player" id="mood-player"></div>
          <div class="mood-marker" id="mood-marker"></div>
          <span class="mood-pct left" id="mood-opp-pct">50%</span>
          <span class="mood-pct right" id="mood-player-pct">50%</span>
        </div>
      </div>
    </div>
    <div class="character opp" id="char-opp" data-emo="idle" aria-hidden="true"><div class="char-bob">${characterSvg(s.opponent.id)}</div></div>
    <div class="character player" id="char-player" data-emo="idle" aria-hidden="true"><div class="char-bob">${characterSvg('timur', app.progress.skin)}</div></div>
    <div class="lane lane-opp" id="lane-opp">
      <div class="lane-notes" id="notes-opp"></div>
      <div class="lane-label">СОПЕРНИК</div>
      <div class="receptors" id="receptors-opp">${receptorsHtml('opp')}</div>
    </div>
    <div class="lane lane-player" id="lane-player">
      <div class="lane-notes" id="notes-player"></div>
      <div class="lane-label">ТЫ</div>
      <div class="receptors" id="receptors-player">${receptorsHtml('player')}</div>
      <div class="keyhints" aria-hidden="true">${DIR_ORDER.map((d) => `<span><kbd>${KEY_HINTS[d][0]}</kbd><kbd>${KEY_HINTS[d][1]}</kbd></span>`).join('')}</div>
    </div>
    <div class="gap-center">
      <div class="judgement" id="judgement" aria-live="polite"></div>
      <div class="combo" id="combo"><span class="combo-x">×</span><span id="combo-num">0</span><small>КОМБО</small></div>
    </div>
    <div class="energy" id="energy">
      <span class="energy-label">${game.training ? 'ТРЕНИРОВКА' : (game.mix ? 'ЭНЕРГИЯ • МИКС' : 'ЭНЕРГИЯ')}</span>
      <div class="energy-track"><div class="energy-fill" id="energy-fill"></div></div>
      <span class="energy-pct" id="energy-pct">${game.training ? '∞' : START_HP + '%'}</span>
      ${game.vibe > 0 ? `<span class="vibe-mini">ВАЙБ +${game.vibe}</span>` : ''}
    </div>
    <div class="fx-layer" id="fx-layer" aria-hidden="true"></div>
    <div class="countdown" id="countdown">
      <div class="countdown-num" id="countdown-num">3</div>
      <div class="countdown-sub" id="countdown-sub">${esc(s.title)} • ${DIFFICULTIES[game.diff].label}${game.vibe > 0 ? ` • вайб +${game.vibe}` : ''}${esc(extraSub)}</div>
    </div>
    <div class="pause-overlay" id="pause-overlay" hidden>
      <div class="pause-card">
        <div class="kicker">ПАУЗА</div>
        <h2>Передохни. Шаурма не остынет.</h2>
        <div class="pause-buttons">
          <button class="btn btn-primary" data-action="resume">Продолжить</button>
          ${game.mix ? '' : '<button class="btn btn-ghost" data-action="retry-section">Повторить участок</button>'}
          <button class="btn btn-ghost" data-action="restart">${game.mix ? 'Начать микс заново' : 'Начать заново'}</button>
          <button class="btn btn-ghost" data-action="quit-select">${game.mix ? 'Остановить микс' : 'К песням'}</button>
        </div>
        <div class="pause-audio">${audioControlsHtml({ big: true })}</div>
        <p class="pause-hint">Esc / P — продолжить • R — начать заново • M — звук</p>
      </div>
    </div>
  </section>`;
}

function bindGameRefs(game) {
  const q = (id) => document.getElementById(id);
  const refs = {
    screen: stage.querySelector('.game-screen'),
    beams: Array.from(stage.querySelectorAll('.bg-beam')),
    strobe: stage.querySelector('.bg-strobe'),
    crowd: stage.querySelector('.bg-crowd'),
    shouts: stage.querySelector('.shout-layer'),
    oppChar: q('char-opp'), playerChar: q('char-player'),
    playerNotesEl: q('notes-player'), oppNotesEl: q('notes-opp'),
    judgement: q('judgement'), combo: q('combo'), comboNum: q('combo-num'),
    scoreNum: q('score-num'), moodOpp: q('mood-opp'), moodPlayer: q('mood-player'), moodMarker: q('mood-marker'),
    moodOppPct: q('mood-opp-pct'), moodPlayerPct: q('mood-player-pct'),
    energy: q('energy'), energyFill: q('energy-fill'), energyPct: q('energy-pct'),
    progressFill: q('progress-fill'), progressKnob: q('progress-knob'), timeCur: q('time-cur'),
    fx: q('fx-layer'), countdown: q('countdown'), countNum: q('countdown-num'),
    pauseOverlay: q('pause-overlay'),
    playerRec: Array.from(q('receptors-player').children),
    oppRec: Array.from(q('receptors-opp').children),
  };
  game.refs = refs;
  updateHud(game);
  updateProgress(game, -1);
}

async function startGame(songIndex, difficultyId = app.difficulty, vibe = 0, opts = {}) {
  const song = SONGS[songIndex];
  if (!song) return;
  const difficulty = difficultyOf(difficultyId);
  const speed = clamp(Number(opts.speed) || 1, 0.4, 1.3);
  let compiled;
  try {
    compiled = compileSong(song, difficulty.id, speed);
    if (opts.startBar > 0) compiled = sliceCompiled(compiled, opts.startBar);
  } catch (err) {
    console.error(err);
    showToast('Не удалось собрать песню. Попробуй ещё раз.');
    return;
  }
  let audioOk = false;
  try { audioOk = await app.audio.unlock(); } catch (err) { console.error(err); }
  syncAudioUI();
  if (!audioOk || !app.audio.ctx || app.audio.ctx.state !== 'running') {
    // Не начинаем песню в тишине: показываем явную кнопку «Включить звук».
    app.pendingStart = { songIndex, difficultyId: difficulty.id, vibe, opts };
    showAudioGate();
    return;
  }
  hideAudioGate();
  app.pendingStart = null;
  haltGame();
  clearMixTimer();
  app.selectedSong = songIndex;
  app.difficulty = difficulty.id;
  app.dialogue = null;
  app.result = null;
  app.screen = 'game';
  const training = !!opts.training;
  const mix = !!opts.mix;
  const mods = { ...app.mods, ...(opts.mods || {}) };
  const settings = { ...difficulty, approachMs: difficulty.approachMs / speed };
  if (training) settings.missHp = 0;
  if (mix) { settings.healPerfect = 0; settings.healGood = 0; }
  const playerNotes = compiled.playerNotes.map((n) => ({ ...n }));
  const oppNotes = compiled.oppNotes.map((n) => ({ ...n }));
  if (mods.mirror) {
    const sw = [3, 1, 2, 0];
    for (const n of [...playerNotes, ...oppNotes]) { n.dirIndex = sw[n.dirIndex]; n.dir = DIR_ORDER[n.dirIndex]; }
  }
  const startBar = Math.max(0, Number(opts.startBar) || 0);
  const game = {
    song, songIndex, diff: difficulty.id,
    compiled: { ...compiled, playerNotes, oppNotes, playerCount: playerNotes.length, oppCount: oppNotes.length },
    settings,
    playerNotes: playerNotes.map((n) => ({ ...n, judged: null, el: null, autoFired: false })),
    oppNotes: oppNotes.map((n) => ({ ...n, processed: false, el: null })),
    pPointer: 0, oppPointer: 0,
    combo: 0, maxCombo: 0, score: 0,
    hp: training ? 100 : (mix ? clamp(Number(opts.hp) || START_HP, 1, 100) : START_HP),
    mood: clamp(vibe, 0, 20),
    stats: { perfect: 0, good: 0, miss: 0 }, totalPlayer: playerNotes.length,
    vibe: clamp(vibe, 0, 20), paused: false, finished: false, ending: null,
    autoMode: null, lastCount: null, t: -1e9, rafId: 0, refs: null,
    _lastBeatIndex: -1, _lastBeatMs: 0, _lastHitMs: null, _crowdTimer: null, _comicBeat: -1,
    training, speed, mods, mix, sectionBar: startBar, failBar: 0,
  };
  app.runOpts = { training, speed, mods: { ...mods }, startBar };
  app.game = game;
  renderStage(gameMarkup(game));
  bindGameRefs(game);
  app.audio.startSong(game.compiled);
  if (game.vibe > 0) showToast(`Зал оценил твой юмор: +${game.vibe} к настроению`, 1900);
  game.rafId = requestAnimationFrame(gameLoop);
  app.rafId = game.rafId;
}

/* ---------- HUD и мелкие эффекты ---------- */
function updateHud(game) {
  const r = game.refs;
  if (!r) return;
  const playerPct = clamp(50 + game.mood / 2, 0, 100);
  const oppPct = 100 - playerPct;
  r.moodOpp.style.width = oppPct.toFixed(2) + '%';
  r.moodPlayer.style.width = playerPct.toFixed(2) + '%';
  r.moodMarker.style.left = oppPct.toFixed(2) + '%';
  r.moodOppPct.textContent = Math.round(oppPct) + '%';
  r.moodPlayerPct.textContent = Math.round(playerPct) + '%';
  r.energyFill.style.width = (game.training ? 100 : clamp(game.hp, 0, 100)).toFixed(1) + '%';
  r.energyPct.textContent = game.training ? '∞' : Math.round(game.hp) + '%';
  r.energy.classList.toggle('low', game.hp < 30);
  r.scoreNum.textContent = formatScore(game.score);
}

function updateProgress(game, t) {
  const r = game.refs;
  const p = clamp(t / game.compiled.durationMs, 0, 1);
  r.progressFill.style.width = (p * 100).toFixed(2) + '%';
  r.progressKnob.style.left = (p * 100).toFixed(2) + '%';
  r.timeCur.textContent = formatTime(clamp(t, 0, game.compiled.durationMs));
}

function setCharEmo(side, emo, ms = 0) {
  const game = app.game;
  if (!game || !game.refs) return;
  const el = side === 'opp' ? game.refs.oppChar : game.refs.playerChar;
  if (!el) return;
  el.dataset.emo = emo;
  const key = '_emoTimer_' + side;
  if (game[key]) clearTimeout(game[key]);
  if (ms > 0) {
    game[key] = setTimeout(() => {
      if (app.game === game && !game.finished && !game.ending && el.dataset.emo !== 'lose') el.dataset.emo = 'idle';
    }, ms);
  }
}

function burst(x, y, color, count, kind = 'good') {
  const game = app.game;
  if (!game || !game.refs || !game.refs.fx) return;
  const colors = [color, '#ffffff', color, '#ffe066'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.className = 'particle ' + kind;
    const ang = (Math.PI * 2 * i) / count + 0.35;
    const dist = kind === 'perfect' ? 6.4 : kind === 'good' ? 4.6 : 3.2;
    p.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(2) + 'cqw');
    p.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(2) + 'cqw');
    p.style.left = x + 'cqw';
    p.style.top = y + 'cqw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = ((i % 3) * 18) + 'ms';
    game.refs.fx.appendChild(p);
    setTimeout(() => p.remove(), 560);
  }
}

function showJudgement(kind, dt = 0) {
  const game = app.game;
  if (!game || !game.refs) return;
  const el = game.refs.judgement;
  let text = JUDGE_LABEL[kind] || kind;
  if (kind === 'good') text = dt < 0 ? 'GOOD • РАНО' : 'GOOD • ПОЗДНО';
  if (kind === 'miss') text = 'MISS';
  el.textContent = text;
  el.className = 'judgement ' + kind;
  void el.offsetWidth;
  el.classList.add('show');
}

const CROWD_WORDS = ['ДАВАЙ!', 'ОГОНЬ!', 'ВЫКУПАЙ!', 'BRUH!', 'WOW!', 'ЕЩЁ!'];
const CROWD_COLORS = ['#ffe066', '#ff4fd8', '#22e3ff', '#7dff4f', '#ff5454', '#ffffff'];
function spawnComicShout(textOverride) {
  const game = app.game;
  if (!game || !game.refs) return;
  const layer = game.refs.shouts || game.refs.fx;
  if (!layer) return;
  if (layer.querySelectorAll('.crowd-shout').length >= 4) return;
  const text = textOverride || CROWD_WORDS[Math.floor(Math.random() * CROWD_WORDS.length)];
  const el = document.createElement('div');
  el.className = 'crowd-shout comic';
  el.textContent = text;
  const color = CROWD_COLORS[Math.floor(Math.random() * CROWD_COLORS.length)];
  const size = 1.25 + Math.random() * 0.9;
  el.style.color = color;
  el.style.fontSize = size.toFixed(2) + 'cqw';
  el.style.textShadow = `0 .18cqw .5cqw rgba(0,0,0,.55), 0 0 1.1cqw ${color}`;
  const left = 8 + Math.random() * 74;
  const top = 38 + Math.random() * 5;
  el.style.left = left.toFixed(1) + 'cqw';
  el.style.top = top.toFixed(1) + 'cqw';
  el.style.setProperty('--rot', ((Math.random() - 0.5) * 20).toFixed(1) + 'deg');
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

function crowdShoutVisual(kind = 'good') {
  const game = app.game;
  if (!game || !game.refs || !game.refs.fx) return;
  spawnComicShout();
  // Подсветить толпу.
  const crowd = game.refs.screen ? game.refs.screen.querySelector('.bg-crowd') : null;
  if (crowd) { crowd.classList.add('hype'); clearTimeout(game._crowdTimer); game._crowdTimer = setTimeout(() => { if (app.game === game) crowd.classList.remove('hype'); }, 900); }
}

function updateCombo(game) {
  const r = game.refs;
  if (!r) return;
  r.comboNum.textContent = String(game.combo);
  r.combo.classList.toggle('show', game.combo >= 2);
  if (game.combo >= 2) retriggerClass(r.combo, 'pop', 170);
}

function resolvePointer(game) {
  while (game.pPointer < game.playerNotes.length && game.playerNotes[game.pPointer].judged) game.pPointer++;
}

/* ---------- попадания ---------- */
function handleLanePress(dir, auto = false) {
  const game = app.game;
  if (!game || game.finished || game.paused || game.ending) return;
  const t = songTimeMs();
  const s = game.settings;
  let best = null;
  let bestAbs = Infinity;
  for (let i = game.pPointer; i < game.playerNotes.length; i++) {
    const n = game.playerNotes[i];
    const dt = t - n.timeMs;
    if (dt < -s.goodMs) break;
    if (n.judged || n.dir !== dir) continue;
    const abs = Math.abs(dt);
    if (abs <= s.goodMs && abs < bestAbs) { best = n; bestAbs = abs; }
  }
  if (best) judgeHit(game, best, t - best.timeMs, t);
  else {
    const rec = game.refs.playerRec[DIR_ORDER.indexOf(dir)];
    retriggerClass(rec, 'pressed', 110);
    if (!auto) retriggerClass(rec, 'tapped', 150);
  }
}

function judgeHit(game, note, dt, t) {
  const s = game.settings;
  const kind = Math.abs(dt) <= s.perfectMs ? 'perfect' : 'good';
  const prevCombo = game.combo;
  note.judged = kind;
  game.stats[kind]++;
  game.combo = prevCombo + 1;
  game.maxCombo = Math.max(game.maxCombo, game.combo);
  const base = kind === 'perfect' ? 350 : 120;
  const bonus = Math.min(prevCombo, 50) * (kind === 'perfect' ? 5 : 2);
  game.score += base + bonus;
  game.hp = Math.min(100, game.hp + (kind === 'perfect' ? s.healPerfect : s.healGood));
  game.mood = clamp(game.mood + (kind === 'perfect' ? s.perfectMood : s.goodMood), -100, 100);
  if (note.el) { note.el.remove(); note.el = null; }
  resolvePointer(game);

  const idx = note.dirIndex;
  const rec = game.refs.playerRec[idx];
  retriggerClass(rec, 'pressed', 100);
  retriggerClass(rec, kind === 'perfect' ? 'hit-perfect' : 'hit-good', kind === 'perfect' ? 230 : 180);
  burst(COL_X[idx], LANE_GEO.burstY.player, COL_COLOR[idx], kind === 'perfect' ? 11 : 6, kind);
  showJudgement(kind, dt);
  updateCombo(game);
  retriggerClass(game.refs.scoreNum, 'pop', 150);
  setCharEmo('player', 'joy', 230);
  if (kind === 'perfect' && game.combo >= 3) setCharEmo('opp', 'hurt', 300);
  app.audio.voiceHit(note.pitch, game.song.voice.tonePlayer, game.song.voice.gainPlayer * 1.06, Math.min(0.24, 0.4 * game.compiled.beatSec));
  game._lastHitMs = t;
  // Толпа кричит на perfect и на комбо-метках.
  if (kind === 'perfect' || (game.combo > 0 && game.combo % 10 === 0)) {
    crowdShoutVisual(kind === 'perfect' ? 'perfect' : 'good');
    try { app.audio.crowdShout(kind === 'perfect' ? 'perfect' : 'good'); } catch (err) { /* звук не критичен */ }
  }
  updateHud(game);
}

function registerMiss(game, note, t) {
  const s = game.settings;
  note.judged = 'miss';
  game.stats.miss++;
  game.combo = 0;
  game.hp = Math.max(0, game.hp - s.missHp);
  game.mood = clamp(game.mood - s.missMood, -100, 100);
  if (note.el && !note.el.classList.contains('missed')) note.el.classList.add('missed');
  resolvePointer(game);
  const rec = game.refs.playerRec[note.dirIndex];
  retriggerClass(rec, 'miss', 320);
  showJudgement('miss');
  try { app.audio.missSound(); } catch (err) { /* ignore */ }
  updateCombo(game);
  setCharEmo('player', 'hurt', 500);
  setCharEmo('opp', 'joy', 360);
  updateHud(game);
}

function autoPlayTick(game, t) {
  const mode = game.autoMode;
  if (!mode || mode === 'miss') return;
  const s = game.settings;
  for (let i = game.pPointer; i < game.playerNotes.length; i++) {
    const n = game.playerNotes[i];
    if (n.judged || n.autoFired) continue;
    const dt = t - n.timeMs;
    if (dt < -s.goodMs) break;
    if (mode === 'perfect') {
      if (t >= n.timeMs - 7) { n.autoFired = true; handleLanePress(n.dir, true); }
    } else if (mode === 'good') {
      const aim = n.timeMs + s.perfectMs + 20;
      if (t >= aim) { n.autoFired = true; handleLanePress(n.dir, true); }
    }
  }
}

/* ---------- игровой цикл ---------- */
function updateCountdown(game, t) {
  const r = game.refs;
  const cd = r.countdown;
  if (t >= 0) {
    if (!cd.classList.contains('hidden')) cd.classList.add('hidden');
    return;
  }
  if (cd.classList.contains('hidden')) cd.classList.remove('hidden');
  const beatsLeft = -t / game.compiled.beatMs;
  let label;
  if (beatsLeft > 3) label = '3';
  else if (beatsLeft > 2) label = '2';
  else if (beatsLeft > 1) label = '1';
  else label = 'В БОЙ!';
  if (label === game.lastCount) return;
  game.lastCount = label;
  r.countNum.textContent = label;
  r.countNum.classList.toggle('go', label === 'В БОЙ!');
  r.countNum.style.animation = 'none';
  void r.countNum.offsetWidth;
  r.countNum.style.animation = '';
}

function renderLane(game, side, t) {
  const isPlayer = side === 'player';
  const notes = isPlayer ? game.playerNotes : game.oppNotes;
  const container = isPlayer ? game.refs.playerNotesEl : game.refs.oppNotesEl;
  const geo = LANE_GEO[side];
  const approach = game.settings.approachMs;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    const k = 1 - (n.timeMs - t) / approach;
    if (k <= 0) break;
    if (isPlayer) {
      if (n.judged === 'perfect' || n.judged === 'good') {
        if (n.el) { n.el.remove(); n.el = null; }
        continue;
      }
      if (n.judged === 'miss' && k > 1.25) {
        if (n.el) { n.el.remove(); n.el = null; }
        continue;
      }
    } else if (n.processed && k > 1.08) {
      if (n.el) { n.el.remove(); n.el = null; }
      continue;
    }
    if (k > 1.35) {
      if (n.el) { n.el.remove(); n.el = null; }
      continue;
    }
    if (!n.el) {
      const el = document.createElement('div');
      el.className = 'note ' + (isPlayer ? 'player-note' : 'opp-note');
      el.dataset.dir = n.dir;
      el.dataset.id = n.id;
      el.innerHTML = arrowSvg(n.dir);
      el.style.setProperty('--x', (COL_X[n.dirIndex] - LANE_INNER_LEFT).toFixed(3) + 'cqw');
      container.appendChild(el);
      n.el = el;
    }
    const y = geo.startRel + (geo.receptorRel - geo.startRel) * k;
    n.el.style.setProperty('--y', y.toFixed(3) + 'cqw');
    if (isPlayer && n.judged === 'miss') n.el.classList.add('missed');
  }
}

/* ---------- живой фон, световое шоу и выкрики на бит ---------- */
function resetStageFx(game) {
  const r = game.refs;
  if (!r || !r.screen) return;
  r.screen.style.setProperty('--bg-brightness', '1.08');
  r.screen.style.setProperty('--bg-saturate', '1.22');
  r.screen.style.setProperty('--bg-hue', '0deg');
  r.screen.style.setProperty('--beat-pulse', '0');
  if (r.beams) for (const b of r.beams) b.style.transform = 'rotate(0deg)';
  if (r.strobe) r.strobe.classList.remove('flash');
  if (r.crowd) r.crowd.classList.remove('hype');
}

function updateStageFx(game, t, bounce) {
  const r = game.refs;
  if (!r || !r.screen) return;
  const beatMs = game.compiled.beatMs;
  const barMs = beatMs * 4;
  const sinceHit = game._lastHitMs == null ? 1e9 : t - game._lastHitMs;
  const hit = sinceHit >= 0 ? Math.pow(Math.max(0, 1 - sinceHit / 260), 2) : 0;
  const hue = (t / 34) % 360;
  const bright = 1.06 + bounce * 0.07 + hit * 0.16;
  const sat = 1.2 + bounce * 0.08 + hit * 0.1;
  r.screen.style.setProperty('--bg-brightness', bright.toFixed(3));
  r.screen.style.setProperty('--bg-saturate', sat.toFixed(3));
  r.screen.style.setProperty('--bg-hue', hue.toFixed(1) + 'deg');
  r.screen.style.setProperty('--beat-pulse', (bounce * 0.55 + hit * 0.45).toFixed(3));

  // Лучи-прожекторы качаются в такт.
  if (r.beams) {
    const ang = 18 + bounce * 8 + hit * 10;
    r.beams[0].style.transform = `rotate(${(ang + Math.sin(t / 900) * 5).toFixed(2)}deg)`;
    r.beams[1].style.transform = `rotate(${(ang * 0.85 + Math.sin(t / 1100 + 1) * 6).toFixed(2)}deg)`;
    r.beams[2].style.transform = `rotate(${(-ang * 0.9 + Math.sin(t / 1000 + 2) * 6).toFixed(2)}deg)`;
    r.beams[3].style.transform = `rotate(${(-ang - Math.sin(t / 800 + 3) * 5).toFixed(2)}deg)`;
    const op = (0.2 + bounce * 0.16 + hit * 0.22).toFixed(3);
    for (const b of r.beams) b.style.opacity = op;
  }

  // Стробоскоп: короткая вспышка на сильной доле, не чаще 2 раз в секунду.
  if (t >= 0 && game._lastBeatMs && t - game._lastBeatMs > 520) game._lastBeatMs = 0;
  const barIndex = Math.floor(t / barMs);
  if (t >= 0 && barIndex !== game._lastBeatIndex) {
    game._lastBeatIndex = barIndex;
    const now = performance.now();
    if (now - game._lastBeatMs > 520 && r.strobe) {
      game._lastBeatMs = now;
      r.strobe.classList.remove('flash');
      void r.strobe.offsetWidth;
      r.strobe.classList.add('flash');
    }
  }
}

function gameLoop() {
  const game = app.game;
  if (!game) return;
  if (!game.finished) {
    game.rafId = requestAnimationFrame(gameLoop);
    app.rafId = game.rafId;
  }
  if (game.paused || game.finished) return;
  const t = songTimeMs();
  game.t = t;
  updateCountdown(game, t);

  const beatPos = t / game.compiled.beatMs;
  const frac = beatPos - Math.floor(beatPos);
  const bounce = Math.pow(1 - frac, 4) * (t >= 0 ? 1 : 0.55);
  const sway = Math.sin(beatPos * Math.PI) * 1.2;

  // Выкрики публики по биту.
  if (t >= 0 && !game.ending) {
    const beatIndex = Math.floor((t + 0.001) / game.compiled.beatMs);
    if (beatIndex !== game._comicBeat) {
      game._comicBeat = beatIndex;
      if (Math.random() < 0.62) spawnComicShout();
    }
  }
  for (const side of ['opp', 'player']) {
    const ch = side === 'opp' ? game.refs.oppChar : game.refs.playerChar;
    if (ch) {
      ch.style.setProperty('--bob', bounce.toFixed(3));
      ch.style.setProperty('--sway', sway.toFixed(2));
    }
  }

  if (t >= 0 && !game.ending) {
    if (game.autoMode) autoPlayTick(game, t);

    // Пропущенные ноты игрока.
    while (game.pPointer < game.playerNotes.length) {
      const n = game.playerNotes[game.pPointer];
      if (n.judged) { game.pPointer++; continue; }
      if (t > n.timeMs + game.settings.goodMs + 6) { registerMiss(game, n, t); continue; }
      break;
    }

    // Нота соперника прозвучала: зал чуть склоняется к нему.
    while (game.oppPointer < game.oppNotes.length && t >= game.oppNotes[game.oppPointer].timeMs) {
      const on = game.oppNotes[game.oppPointer++];
      if (on.processed) continue;
      on.processed = true;
      game.mood = clamp(game.mood - game.settings.oppPressure, -100, 100);
      retriggerClass(game.refs.oppRec[on.dirIndex], 'opp-hit', 180);
      burst(COL_X[on.dirIndex], LANE_GEO.burstY.opp, game.song.palette.accent, 4, 'opp');
      setCharEmo('opp', 'joy', 250);
      updateHud(game);
    }
  }

  renderLane(game, 'opp', t);
  renderLane(game, 'player', t);
  updateProgress(game, t);
  updateStageFx(game, t, bounce);

  if (!game.ending) {
    if (game.hp <= 0) startEnding(game, false, 'hp', t);
    else if (t >= game.compiled.durationMs && game.pPointer >= game.playerNotes.length) startEnding(game, game.training ? true : game.mood > 0, 'end', t);
  }
  if (game.ending && t >= game.ending.at) finishGame(game, game.ending.win, game.ending.reason);
}

function startEnding(game, win, reason, t) {
  game.failBar = Math.max(0, Math.floor(t / (4 * game.compiled.beatMs)));
  game.ending = { win, reason, at: t + (reason === 'end' ? 620 : 820) };
  if (game.refs && game.refs.judgement) game.refs.judgement.className = 'judgement';
  if (game.refs && game.refs.screen) game.refs.screen.classList.add('is-ending');
  setCharEmo('opp', win ? 'lose' : 'joy', 0);
  setCharEmo('player', win ? 'joy' : 'lose', 0);
}

function togglePause(force) {
  const game = app.game;
  if (!game || game.finished || game.ending) return;
  const next = typeof force === 'boolean' ? force : !game.paused;
  if (next === game.paused) return;
  game.paused = next;
  const overlay = game.refs.pauseOverlay;
  if (next) {
    overlay.hidden = false;
    overlay.classList.remove('show');
    void overlay.offsetWidth;
    overlay.classList.add('show');
    app.audio.pause();
    syncAudioUI();
  } else {
    overlay.hidden = true;
    overlay.classList.remove('show');
    app.audio.resume().then((ok) => {
      syncAudioUI();
      if (!ok && app.game === game && !game.finished && !game.paused) {
        showToast('Звук не включился. Нажми «Включить звук» ещё раз.', 2200);
        togglePause(true);
      }
    }).catch(() => { syncAudioUI(); });
  }
}

function rankFor(accuracy, misses) {
  if (misses === 0 && accuracy >= 0.95) return 'S';
  if (accuracy >= 0.86) return 'A';
  if (accuracy >= 0.74) return 'B';
  if (accuracy >= 0.58) return 'C';
  return 'D';
}

function finishGame(game, win, reason) {
  if (game.finished) return;
  game.finished = true;
  if (app.rafId) cancelAnimationFrame(app.rafId);
  app.rafId = 0;
  game.rafId = 0;
  app.audio.stopSong();
  const st = game.stats;
  const total = game.totalPlayer;
  const judged = st.perfect + st.good + st.miss;
  const accuracy = total > 0 ? clamp((st.perfect + st.good * 0.7) / total, 0, 1) : 0;
  const rank = win ? rankFor(accuracy, st.miss) : '—';
  const song = game.song;
  const key = `${song.id}:${game.diff}`;
  const prevBest = app.progress.best[key];
  const prevUnlocked = app.progress.unlocked;

  // ---- Бесконечный микс ----
  if (game.mix) {
    const mix = app.mix || (app.mix = { active: true, hp: game.hp, songsDone: 0, score: 0, idx: game.songIndex, diff: game.diff });
    const newAchievements = [];
    if (game.maxCombo >= 50) { const a = unlockAchievement('combo50'); if (a) newAchievements.push(a); }
    if (game.maxCombo >= 100) { const a = unlockAchievement('combo100'); if (a) newAchievements.push(a); }
    if (win) {
      mix.hp = game.hp;
      mix.songsDone += 1;
      mix.score += Math.round(game.score);
      mix.idx = game.songIndex;
      if (mix.songsDone >= 5) { const a = unlockAchievement('mix5'); if (a) newAchievements.push(a); }
      if (mix.songsDone > app.progress.mixBest) app.progress.mixBest = mix.songsDone;
      saveProgress();
      app.game = null;
      app.screen = 'mix';
      renderMixTransition(newAchievements);
      return;
    }
    if (mix.songsDone >= 5) { const a = unlockAchievement('mix5'); if (a && !newAchievements.includes(a)) newAchievements.push(a); }
    if (mix.songsDone > app.progress.mixBest) app.progress.mixBest = mix.songsDone;
    if (mix.songsDone > 0) app.progress.points += Math.max(1, Math.round(mix.score / 200));
    saveProgress();
    app.mix = null;
    app.result = {
      win: false, reason: 'hp', songIndex: game.songIndex, songId: song.id, difficulty: game.diff,
      stats: { ...st }, score: Math.round(game.score), maxCombo: game.maxCombo, accuracy, rank,
      moodPct: clamp(50 + game.mood / 2, 0, 100), hp: 0, totalNotes: total, judgedCount: judged, vibe: 0,
      newBest: false, unlockedNew: false, isFinal: false, mixEnd: true,
      mixSongs: mix.songsDone, mixScore: Math.round(mix.score), newAchievements,
      opts: { ...app.runOpts },
    };
    app.game = null;
    app.screen = 'result';
    renderResult();
    return;
  }

  // ---- Тренировка: без энергии и без проигрыша, прогресс не меняется ----
  if (game.training) {
    app.result = {
      win: true, reason: 'end', songIndex: game.songIndex, songId: song.id, difficulty: game.diff,
      stats: { ...st }, score: Math.round(game.score), maxCombo: game.maxCombo, accuracy, rank,
      moodPct: clamp(50 + game.mood / 2, 0, 100), hp: 100, totalNotes: total, judgedCount: judged,
      vibe: 0, newBest: false, unlockedNew: false, isFinal: false, isBonus: false,
      training: true, speed: game.speed || 1, sectionBar: game.sectionBar || 0, failBar: game.failBar || 0,
      newAchievements: [], opts: { ...app.runOpts },
    };
    app.game = null;
    app.screen = 'result';
    renderResult();
    return;
  }

  // ---- Обычный забег ----
  let newBest = false;
  let bonusUnlockedNow = false;
  const newAchievements = [];
  // Рекорд сохраняется в localStorage после каждого забега: счёт, оценка, точность и макс. комбо.
  const runScore = Math.round(game.score);
  const prevWasWin = !prevBest || prevBest.win !== false;
  if (!prevBest || (win && runScore > prevBest.score) || (!win && !prevWasWin && runScore > prevBest.score)) {
    app.progress.best[key] = {
      score: runScore, rank, acc: Number(accuracy.toFixed(4)), maxCombo: game.maxCombo,
      date: Date.now(), win: !!win,
    };
    newBest = true;
  }
  if (win) {
    app.progress.wins[song.id] = true;
    if (!song.bonus && !song.extra) app.progress.unlocked = Math.max(app.progress.unlocked, Math.min(MAIN_SONG_COUNT, game.songIndex + 2));
    if (game.songIndex === FINAL_INDEX) app.progress.finalSeen = true;
    if (game.songIndex === FINAL_INDEX && rank === 'S' && !app.progress.bonusUnlocked) {
      app.progress.bonusUnlocked = true;
      bonusUnlockedNow = true;
    }
    app.progress.points += Math.max(1, Math.round(game.score / 100));
    const tryAch = (id) => { const a = unlockAchievement(id); if (a) newAchievements.push(a); };
    tryAch('first');
    if (st.miss === 0) tryAch('nomiss');
    if (rank === 'S') tryAch('rankS');
    if (game.score >= 50000) tryAch('score50k');
    const winCount = SONGS.filter((s) => !s.bonus && !s.extra && app.progress.wins[s.id]).length;
    if (winCount >= 10) tryAch('half');
    if (winCount >= MAIN_SONG_COUNT) tryAch('all');
    if (song.bonus) tryAch('bonus');
  }
  if (game.maxCombo >= 50) { const a = unlockAchievement('combo50'); if (a) newAchievements.push(a); }
  if (game.maxCombo >= 100) { const a = unlockAchievement('combo100'); if (a) newAchievements.push(a); }

  // История: последние 10 забегов по каждой песне.
  const histEntry = { score: Math.round(game.score), rank, acc: Number(accuracy.toFixed(4)), maxCombo: game.maxCombo, diff: game.diff, win: !!win, date: Date.now(), mods: [] };
  if (game.mods && game.mods.mirror) histEntry.mods.push('зеркало');
  if (game.mods && game.mods.fast) histEntry.mods.push('+10%');
  if (game.mods && game.mods.noHints) histEntry.mods.push('без подсказок');
  const hist = Array.isArray(app.progress.history[song.id]) ? app.progress.history[song.id] : [];
  app.progress.history[song.id] = [histEntry, ...hist].slice(0, 10);
  saveProgress();

  const isFinal = win && game.songIndex === FINAL_INDEX;
  const isBonus = win && (!!song.bonus || !!song.extra);
  const failBar = game.failBar || Math.max(0, Math.floor(Math.max(0, game.t || 0) / (4 * game.compiled.beatMs)));
  app.result = {
    win, reason, songIndex: game.songIndex, songId: song.id, difficulty: game.diff,
    stats: { ...st }, score: Math.round(game.score), maxCombo: game.maxCombo,
    accuracy, rank, moodPct: clamp(50 + game.mood / 2, 0, 100), hp: Math.max(0, game.hp),
    totalNotes: total, judgedCount: judged, vibe: game.vibe, newBest,
    unlockedNew: win && app.progress.unlocked > prevUnlocked, isFinal, isBonus,
    bonusUnlockedNow, newAchievements, failBar, sectionBar: game.sectionBar || 0,
    mods: game.mods, opts: { ...app.runOpts },
  };
  app.game = null;
  app.screen = 'result';
  renderResult();
}

/* ============================== МИКС ============================== */
function clearMixTimer() {
  if (app.mixTimer) clearTimeout(app.mixTimer);
  app.mixTimer = null;
}

function startMix(startIndex = 0) {
  clearMixTimer();
  const idx = ((Number(startIndex) || 0) % MAIN_SONG_COUNT + MAIN_SONG_COUNT) % MAIN_SONG_COUNT;
  app.mix = { active: true, hp: START_HP, songsDone: 0, score: 0, idx, diff: app.difficulty };
  app.mixNext = null;
  startGame(idx, app.difficulty, 0, { mix: true, hp: START_HP, speed: 1, mods: { mirror: false, fast: false, noHints: false } });
}

function renderMixTransition(newAchievements = []) {
  const mix = app.mix;
  if (!mix) { goMenu(); return; }
  const nextIndex = (mix.idx + 1) % MAIN_SONG_COUNT;
  const nextSong = SONGS[nextIndex];
  app.mixNext = { nextIndex };
  clearMixTimer();
  app.screen = 'mix';
  renderStage(`
  <section class="screen mix-screen" style="${themeStyle(nextSong.palette)}">
    ${sceneBg()}
    ${audioControlsHtml({ dock: true })}
    <div class="mix-card">
      <div class="kicker">БЕСКОНЕЧНЫЙ МИКС • ПРОЙДЕНО ПЕСЕН: ${mix.songsDone}</div>
      <h1 class="result-title">ДАЛЬШЕ!</h1>
      <p class="mix-next">Следующая: <b>${esc(nextSong.title)}</b> — ${esc(nextSong.opponent.name)}</p>
      <p class="mix-stats">Энергия: <b>${Math.round(mix.hp)}%</b> <span class="dot">•</span> Очки микса: <b>${formatScore(mix.score)}</b> <span class="dot">•</span> Энергия между песнями не восстанавливается.</p>
      ${newAchievements.length ? `<div class="ach-new">${newAchievements.map((a) => `<span class="ach-chip">ДОСТИЖЕНИЕ: ${esc(a.title)}</span>`).join('')}</div>` : ''}
      <div class="result-actions">
        <button class="btn btn-primary" data-action="mix-continue">Дальше сейчас ▶</button>
        <button class="btn btn-ghost" data-action="mix-stop">Остановить микс</button>
      </div>
    </div>
  </section>`);
  app.mixTimer = setTimeout(() => { continueMix(); }, 1800);
}

function continueMix() {
  clearMixTimer();
  const mix = app.mix;
  if (!mix || !mix.active) return;
  const nx = app.mixNext ? app.mixNext.nextIndex : (mix.idx + 1) % MAIN_SONG_COUNT;
  app.mixNext = null;
  startGame(nx, mix.diff, 0, { mix: true, hp: mix.hp, speed: 1, mods: { mirror: false, fast: false, noHints: false } });
}

function stopMix() {
  clearMixTimer();
  const mix = app.mix;
  if (!mix) { goMenu(); return; }
  if (mix.songsDone > app.progress.mixBest) app.progress.mixBest = mix.songsDone;
  if (mix.songsDone > 0) app.progress.points += Math.max(1, Math.round(mix.score / 200));
  saveProgress();
  app.mix = null;
  app.mixNext = null;
  const songIndex = app.selectedSong || 0;
  app.result = {
    win: false, reason: 'stop', songIndex, songId: SONGS[songIndex].id, difficulty: app.difficulty,
    stats: { perfect: 0, good: 0, miss: 0 }, score: 0, maxCombo: 0, accuracy: 0, rank: '—',
    moodPct: 50, hp: 0, totalNotes: 0, judgedCount: 0, vibe: 0, newBest: false, unlockedNew: false,
    isFinal: false, mixEnd: true, mixStopped: true, mixSongs: mix.songsDone, mixScore: Math.round(mix.score),
    newAchievements: [], opts: {},
  };
  app.screen = 'result';
  renderResult();
}

/* ============================== РЕЗУЛЬТАТЫ ============================== */
function renderResult() {
  const r = app.result;
  if (!r) return;
  app.screen = 'result';
  const song = SONGS[r.songIndex];
  const diff = difficultyOf(r.difficulty);
  const win = r.win;
  const isFinal = !!r.isFinal;
  const isBonus = !!r.isBonus;
  const isExtra = !!song.extra;
  const isLastMain = win && !isBonus && r.songIndex >= MAIN_SONG_COUNT - 1;
  const isMix = !!r.mixEnd;
  const isTrain = !!r.training;
  const title = isMix ? (r.mixStopped ? 'МИКС ОСТАНОВЛЕН' : 'МИКС ЗАКОНЧЕН') : isTrain ? 'ТРЕНИРОВКА ЗАВЕРШЕНА' : win ? (isFinal ? 'ФИНАЛ ВЗЯТ!' : isExtra ? 'ТРЕК ВЗЯТ!' : isBonus ? 'БОНУС ВЗЯТ!' : 'ПОБЕДА!') : 'СОПЕРНИК ПОБЕДИЛ';
  const overline = isMix ? `ПРОЙДЕНО ПЕСЕН В МИКСЕ: ${r.mixSongs || 0}` : isTrain ? `ТРЕНИРОВКА • СКОРОСТЬ ${Math.round((r.speed || 1) * 100)}%` : win ? (isFinal ? 'ЗОЛОТОЙ ЛАВАШ ТВОЙ' : isExtra ? 'БЛОК ПОСЛЕ БИСА' : isBonus ? 'СЕКРЕТНЫЙ ТРЕК' : 'РАУНД ВЗЯТ') : (r.reason === 'hp' ? 'ЭНЕРГИЯ ЗАКОНЧИЛАСЬ' : 'ЗАЛ ВЫБРАЛ ЕГО');
  const quote = isMix ? (r.mixStopped ? 'Ты решил остановить микс и сохранил силы.' : 'Энергия закончилась — микс остановлен. В следующий раз пройди дальше!') : win ? song.story.winQuote : song.story.loseQuote;
  const note = isMix
    ? `Лучший результат микса: ${app.progress.mixBest} песен подряд.`
    : isTrain
      ? 'Тренировка не меняет рекорды и прогресс. Энергия не тратится.'
      : win
        ? (isFinal ? 'Ты прошёл весь фестиваль!' : isExtra ? 'Трек из блока после биса пройден!' : isBonus ? 'Секретный трек пройден!' : r.unlockedNew ? 'Соперник повержен, следующая песня открыта!' : r.newBest ? 'Новый рекорд! Соперник снова повержен.' : 'Соперник повержен!')
        : (r.reason === 'hp' ? 'Энергия закончилась — соперник дожал. Попробуй ещё раз!' : 'Зал выбрал соперника. Попробуй ещё раз!');
  const oppEmo = win ? 'lose' : 'joy';
  const heroEmo = win ? 'joy' : 'lose';
  const st = r.stats;
  const endingHtml = isFinal
    ? `<div class="ending-card"><div class="ending-kicker">ФИНАЛ</div><h3>${esc(ENDING.title)}</h3>${ENDING.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`
    : '';
  const mixHtml = isMix
    ? `<div class="ending-card mix-result"><div class="ending-kicker">БЕСКОНЕЧНЫЙ МИКС</div><h3>Песен пройдено: ${r.mixSongs || 0}</h3><p>Очки микса: ${formatScore(r.mixScore || 0)}. Лучший результат: ${app.progress.mixBest}.</p></div>`
    : '';
  const achHtml = r.newAchievements && r.newAchievements.length
    ? `<div class="ach-new">${r.newAchievements.map((a) => `<span class="ach-chip">ДОСТИЖЕНИЕ: ${esc(a.title)} — ${esc(a.desc)}</span>`).join('')}</div>`
    : '';
  const bonusHtml = r.bonusUnlockedNow ? '<div class="bonus-note">Открыта бонус-песня «Бис!» — она ждёт в списке песен.</div>' : '';
  const actions = isMix
    ? `<div class="result-actions">
        <button class="btn btn-primary" data-action="mix-again">Ещё раз</button>
        <button class="btn btn-ghost" data-action="go-menu">В меню</button>
        <button class="btn btn-ghost" data-action="quit-select">К выбору песен</button>
      </div>`
    : isTrain
      ? `<div class="result-actions">
        <button class="btn btn-primary" data-action="retry">Ещё раз</button>
        <button class="btn btn-ghost" data-action="retry-section">Повторить участок</button>
        <button class="btn btn-ghost" data-action="quit-select">К выбору песен</button>
      </div>`
      : win
        ? `<div class="result-actions">
        ${(isFinal || isBonus || isLastMain) ? `<button class="btn btn-primary" data-action="go-menu">В меню</button>` : `<button class="btn btn-primary" data-action="next-song">Следующая песня →</button>`}
        <button class="btn btn-ghost" data-action="retry">Ещё раз</button>
        <button class="btn btn-ghost" data-action="quit-select">К выбору песен</button>
      </div>`
        : `<div class="result-actions">
        <button class="btn btn-primary" data-action="retry">Ещё раз</button>
        ${r.failBar > 0 ? '<button class="btn btn-ghost" data-action="retry-section">Повторить участок</button>' : ''}
        <button class="btn btn-ghost" data-action="retry-dialogue">В диалог</button>
        <button class="btn btn-ghost" data-action="quit-select">К выбору песен</button>
      </div>`;

  renderStage(`
  <section class="screen result-screen ${win ? 'is-win' : 'is-lose'} ${isMix ? 'is-mix' : ''} ${isTrain ? 'is-training' : ''}" style="${themeStyle(song.palette)}--beat-dur:${((60 / song.bpm) * 2).toFixed(3)}s;--opp-color:${song.palette.accent};">
    ${sceneBg()}
    ${audioControlsHtml({ dock: true })}
    <header class="result-head">
      <div class="kicker">${overline}</div>
      <h1 class="result-title">${title}</h1>
      <div class="result-sub">${esc(song.title)} • ${diff.label}${r.vibe > 0 ? ` • вайб +${r.vibe}` : ''}${isTrain ? ` • ${Math.round((r.speed || 1) * 100)}%` : ''}</div>
    </header>
    <div class="result-char opp" data-emo="${oppEmo}" aria-hidden="true"><div class="char-bob">${characterSvg(song.opponent.id)}</div></div>
    <div class="result-char player" data-emo="${heroEmo}" aria-hidden="true"><div class="char-bob">${characterSvg('timur', app.progress.skin)}</div></div>
    <div class="result-panel">
      <div class="result-quote">${esc(quote)}</div>
      ${endingHtml}
      ${mixHtml}
      ${bonusHtml}
      ${achHtml}
      <div class="stats-grid">
        <div class="stat stat-rank"><span class="stat-label">РАНГ</span><span class="rank-badge rank-${esc(r.rank)}">${esc(r.rank)}</span></div>
        <div class="stat"><span class="stat-label">СЧЁТ</span><span class="stat-value">${formatScore(r.score)}</span></div>
        <div class="stat"><span class="stat-label">ТОЧНОСТЬ</span><span class="stat-value">${formatPercent(r.accuracy, 1)}</span></div>
        <div class="stat"><span class="stat-label">МАКС. КОМБО</span><span class="stat-value">×${r.maxCombo}</span></div>
        <div class="stat stat-p"><span class="stat-label">PERFECT</span><span class="stat-value">${st.perfect}</span></div>
        <div class="stat stat-g"><span class="stat-label">GOOD</span><span class="stat-value">${st.good}</span></div>
        <div class="stat stat-m"><span class="stat-label">MISS</span><span class="stat-value">${st.miss}</span></div>
        <div class="stat"><span class="stat-label">ЗАЛ ЗА ТЕБЯ</span><span class="stat-value">${Math.round(r.moodPct)}%</span></div>
      </div>
      <div class="result-note ${win ? 'good' : ''}">${r.newBest && win ? '<span class="best-chip">НОВЫЙ РЕКОРД</span> ' : ''}${note} <span class="result-notes-count">Нот сыграно: ${r.judgedCount} из ${r.totalNotes}.</span></div>
      ${actions}
    </div>
    <div class="result-hint"><kbd>Enter</kbd> — ${isMix || isTrain ? 'ещё раз' : win ? ((isFinal || isBonus || isLastMain) ? 'в меню' : 'следующая песня') : 'ещё раз'} <span class="dot">•</span> <kbd>R</kbd> — ещё раз <span class="dot">•</span> <kbd>Esc</kbd> — к выбору песен</div>
  </section>`);
}

function moveSelection(step) {
  const n = SONGS.length;
  for (let i = 0; i < n; i++) {
    const idx = ((app.selectedSong + step * (i + 1)) % n + n) % n;
    if (isUnlocked(idx)) {
      app.selectedSong = idx;
      uiTick(720);
      renderSelect();
      return;
    }
  }
}

function triggerResultPrimary() {
  const r = app.result;
  if (!r) return;
  if (r.mixEnd) { startMix(0); return; }
  if (r.training) { startGame(r.songIndex, r.difficulty, 0, { ...(r.opts || app.runOpts), startBar: r.sectionBar || 0 }); return; }
  if (!r.win) { startGame(r.songIndex, r.difficulty, 0, { ...(r.opts || app.runOpts) }); return; }
  if (r.isFinal || r.isBonus || r.songIndex >= MAIN_SONG_COUNT - 1) { goMenu(); return; }
  nextAfterWin(r.songIndex, r.difficulty);
}

function nextAfterWin(songIndex, difficulty) {
  if (songIndex === 4 && !app.progress.comicSeen) { openComic(); return; }
  startDialogue(songIndex + 1, difficulty);
}

/* ============================== КОМИКС ============================== */
function openComic() {
  haltGame();
  app.dialogue = null;
  app.result = null;
  app.screen = 'comic';
  renderComic();
}

function comicArt(kind) {
  if (kind === 'dawn') {
    return `<div class="comic-scene dawn"><div class="comic-sun"></div><div class="comic-chars">${characterSvg('barsik')}${characterSvg('timur', app.progress.skin)}</div></div>`;
  }
  if (kind === 'flyer') {
    return `<div class="comic-flyer"><div class="flyer-top">ГОРОДСКОЙ</div><div class="flyer-title">ШАУРМА-ФЕСТ</div><div class="flyer-sub">Сегодня • от рассвета до следующей ночи</div><div class="flyer-art">${characterSvg('timur', app.progress.skin)}</div><div class="flyer-foot">Вход: один ритм • Приз: Золотой лаваш</div></div>`;
  }
  return `<div class="comic-scene fedor"><div class="comic-chars">${characterSvg('fedor')}</div></div>`;
}

function renderComic() {
  app.screen = 'comic';
  renderStage(`
  <section class="screen comic-screen" style="${themeStyle(MENU_PALETTE)}">
    ${sceneBg()}
    <header class="comic-head">
      <div class="kicker">${esc(COMIC.kicker)}</div>
      <h1>${esc(COMIC.title)}</h1>
    </header>
    <div class="comic-strip">
      ${COMIC.panels.map((p, i) => `<article class="comic-panel"><div class="comic-art">${comicArt(p.art)}</div><div class="comic-num">${i + 1}</div><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></article>`).join('')}
    </div>
    <div class="comic-actions">
      <button class="btn btn-primary btn-big" data-action="comic-continue">Начать продолжение →</button>
      <button class="btn btn-ghost" data-action="go-select">К песням</button>
    </div>
  </section>`);
}

function continueComic() {
  app.progress.comicSeen = true;
  saveProgress();
  startDialogue(5, app.difficulty);
}

/* ============================== ГАРДЕРОБ И ДОСТИЖЕНИЯ ============================== */
function renderWardrobe() {
  haltGame();
  app.dialogue = null;
  app.result = null;
  app.screen = 'wardrobe';
  const p = app.progress;
  renderStage(`
  <section class="screen wardrobe-screen" style="${themeStyle(MENU_PALETTE)}">
    ${sceneBg()}
    <header class="wardrobe-head">
      <button class="btn btn-ghost btn-small" data-action="go-menu">← В меню</button>
      <div class="wardrobe-heading"><div class="kicker">ГАРДЕРОБ ТИМУРА</div><h1>Скины за очки</h1></div>
      <div class="points-badge">Очки стиля: <b>${p.points}</b></div>
    </header>
    <div class="wardrobe-grid">
      ${SKINS.map((s) => {
        const owned = p.skins.includes(s.id);
        const active = p.skin === s.id;
        const canBuy = p.points >= s.price;
        return `<article class="skin-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
          <div class="skin-art">${characterSvg('timur', s.id)}</div>
          <h3 class="skin-name">${esc(s.name)}</h3>
          <p class="skin-desc">${esc(s.desc)}</p>
          <div class="skin-price">${s.price === 0 ? 'Бесплатно' : s.price + ' очков'}</div>
          <button class="btn ${active ? 'btn-ghost' : 'btn-primary'} btn-small" data-action="${owned ? 'skin-equip' : 'skin-buy'}" data-skin="${s.id}" ${active || (!owned && !canBuy) ? 'disabled' : ''}>
            ${active ? 'Надето' : owned ? 'Надеть' : (canBuy ? 'Купить' : 'Не хватает очков')}
          </button>
        </article>`;
      }).join('')}
    </div>
    <p class="wardrobe-hint">Очки стиля дают за победы в песнях и за пройденные песни в миксе. Скин меняет вид Тимура в меню, диалогах, игре и результатах.</p>
  </section>`);
}

function renderAchievements() {
  haltGame();
  app.dialogue = null;
  app.result = null;
  app.screen = 'achievements';
  const done = ACHIEVEMENTS.filter((a) => app.progress.achievements[a.id]).length;
  renderStage(`
  <section class="screen ach-screen" style="${themeStyle(MENU_PALETTE)}">
    ${sceneBg()}
    <header class="wardrobe-head">
      <button class="btn btn-ghost btn-small" data-action="go-menu">← В меню</button>
      <div class="wardrobe-heading"><div class="kicker">ДОСТИЖЕНИЯ</div><h1>${done} из ${ACHIEVEMENTS.length}</h1></div>
      <div class="points-badge">Очки стиля: <b>${app.progress.points}</b> <span class="dot">•</span> Лучший микс: <b>${app.progress.mixBest}</b></div>
    </header>
    <div class="ach-grid">
      ${ACHIEVEMENTS.map((a) => {
        const ok = !!app.progress.achievements[a.id];
        return `<article class="ach-card ${ok ? 'unlocked' : 'locked'}"><div class="ach-mark">${ok ? '★' : '☆'}</div><div><h3>${esc(a.title)}</h3><p>${esc(a.desc)}</p></div><span class="ach-state">${ok ? 'ПОЛУЧЕНО' : 'ЗАКРЫТО'}</span></article>`;
      }).join('')}
    </div>
  </section>`);
}

/* ============================== ДЕЙСТВИЯ ============================== */
function handleAction(action, data) {
  switch (action) {
    case 'toggle-mute': {
      const muted = app.audio.toggleMute();
      syncAudioUI();
      if (!muted) uiTick(900);
      break;
    }
    case 'enable-sound':
      enableSoundFromGate();
      break;
    case 'audio-gate-cancel':
      app.pendingStart = null;
      hideAudioGate();
      break;
    case 'start':
      goSelect();
      break;
    case 'start-mix':
      ensureAudioFromGesture();
      startMix(0);
      break;
    case 'go-menu':
      goMenu();
      break;
    case 'go-select':
    case 'quit-select':
      goSelect();
      break;
    case 'select-song': {
      const idx = Number(data.index);
      if (!SONGS[idx]) break;
      app.selectedSong = idx;
      renderSelect();
      if (!isUnlocked(idx)) showToast('Песня закрыта. Сначала победи в предыдущей!');
      break;
    }
    case 'select-diff': {
      if (!DIFFICULTIES[data.diff]) break;
      app.difficulty = data.diff;
      renderSelect();
      break;
    }
    case 'set-mode':
      app.training = data.mode === 'training';
      renderSelect();
      break;
    case 'set-speed': {
      const sp = Number(data.speed);
      if ([100, 75, 50].includes(sp)) app.trainingSpeed = sp / 100;
      renderSelect();
      break;
    }
    case 'toggle-mod': {
      if (data.mod && Object.prototype.hasOwnProperty.call(app.mods, data.mod)) app.mods[data.mod] = !app.mods[data.mod];
      renderSelect();
      break;
    }
    case 'start-battle': {
      const idx = app.selectedSong;
      if (!isUnlocked(idx)) { showToast('Сначала победи в предыдущей песне!'); break; }
      startGame(idx, app.difficulty, 0, buildStartOpts());
      break;
    }
    case 'start-dialogue':
      if (isUnlocked(app.selectedSong)) startDialogue(app.selectedSong, app.difficulty);
      else showToast('Сначала победи в предыдущей песне!');
      break;
    case 'dialogue-next':
      advanceDialogue();
      break;
    case 'dialogue-choice':
      chooseDialogue(Number(data.choice));
      break;
    case 'dialogue-restart':
      restartDialogue();
      break;
    case 'dialogue-skip':
    case 'start-dialogue-game': {
      const vibe = app.dialogue ? app.dialogue.vibeTotal : 0;
      startGame(app.selectedSong, app.difficulty, vibe, buildStartOpts());
      break;
    }
    case 'pause':
      togglePause(true);
      break;
    case 'resume':
      togglePause(false);
      break;
    case 'retry-section': {
      const g = app.game;
      if (g && !g.finished && !g.ending) {
        const curBar = Math.max(0, Math.floor(songTimeMs() / (4 * g.compiled.beatMs)));
        const startBar = Math.max(0, curBar - 8);
        startGame(g.songIndex, g.diff, 0, { ...app.runOpts, startBar });
      } else if (app.result) {
        const r = app.result;
        const base = r.failBar || r.sectionBar || 0;
        startGame(r.songIndex, r.difficulty, 0, { ...(r.opts || app.runOpts), startBar: Math.max(0, base - 8) });
      }
      break;
    }
    case 'restart': {
      const g = app.game;
      if (g) {
        if (g.mix) startMix(g.songIndex);
        else startGame(g.songIndex, g.diff, 0, { ...app.runOpts, startBar: g.sectionBar || 0 });
      }
      break;
    }
    case 'retry': {
      const r = app.result;
      if (r) {
        if (r.mixEnd) startMix(0);
        else startGame(r.songIndex, r.difficulty, 0, { ...(r.opts || app.runOpts) });
      }
      break;
    }
    case 'retry-dialogue': {
      const r = app.result;
      if (r) startDialogue(r.songIndex, r.difficulty);
      break;
    }
    case 'next-song': {
      const r = app.result;
      if (r && r.songIndex + 1 < SONGS.length) nextAfterWin(r.songIndex, r.difficulty);
      else goMenu();
      break;
    }
    case 'mix-continue':
      continueMix();
      break;
    case 'mix-stop':
      stopMix();
      break;
    case 'mix-again':
      startMix(0);
      break;
    case 'open-wardrobe':
      renderWardrobe();
      break;
    case 'open-achievements':
      renderAchievements();
      break;
    case 'skin-buy': {
      const s = SKINS.find((x) => x.id === data.skin);
      if (!s) break;
      if (app.progress.skins.includes(s.id)) { app.progress.skin = s.id; saveProgress(); renderWardrobe(); break; }
      if (app.progress.points < s.price) { showToast('Не хватает очков стиля!'); break; }
      app.progress.points -= s.price;
      app.progress.skins.push(s.id);
      app.progress.skin = s.id;
      saveProgress();
      uiTick(940);
      showToast(`Куплен скин «${s.name}»`);
      renderWardrobe();
      break;
    }
    case 'skin-equip': {
      const s = SKINS.find((x) => x.id === data.skin);
      if (s && app.progress.skins.includes(s.id)) { app.progress.skin = s.id; saveProgress(); renderWardrobe(); }
      break;
    }
    case 'comic-continue':
      continueComic();
      break;
    default:
      break;
  }
}

/* ============================== СОБЫТИЯ ============================== */
const CLICK_TICK_ACTIONS = new Set(['start', 'start-mix', 'go-menu', 'go-select', 'quit-select', 'select-song', 'select-diff', 'start-dialogue', 'dialogue-restart', 'set-mode', 'set-speed', 'toggle-mod', 'open-wardrobe', 'open-achievements']);

stage.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
  if (!target || target.disabled) return;
  const action = target.dataset.action;
  ensureAudioFromGesture();
  if (action === 'enable-sound') {
    // enableSoundFromGate сам управляет блокировкой кнопки и запуском песни.
    if (target.closest('#audio-gate')) { handleAction(action, target.dataset); return; }
  }
  if (app.screen !== 'game' && CLICK_TICK_ACTIONS.has(action)) uiTick(action === 'select-diff' ? 840 : 680);
  handleAction(action, target.dataset);
  if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
});

stage.addEventListener('input', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.matches('[data-audio-volume]')) {
    app.audio.setVolume(Number(target.value) / 100);
    syncAudioUI();
  } else if (target.matches('[data-calib]')) {
    app.audio.setOffsetMs(Number(target.value));
    syncAudioUI();
  }
});

stage.addEventListener('change', (event) => {
  const t = event.target;
  if (t instanceof Element && (t.matches('[data-audio-volume]') || t.matches('[data-calib]'))) t.blur();
});

window.addEventListener('keydown', (event) => {
  const code = event.code || '';
  const key = String(event.key || '').toLowerCase();
  const active = document.activeElement;

  // Окно «Включить звук» перехватывает клавиатуру, пока звук не включён.
  if (document.getElementById('audio-gate')) {
    if (code === 'Escape') { event.preventDefault(); app.pendingStart = null; hideAudioGate(); }
    else if (code === 'Enter' || code === 'Space') { event.preventDefault(); enableSoundFromGate(); }
    return;
  }

  const onButton = active && (active.tagName === 'BUTTON' || active.tagName === 'A' || active.tagName === 'INPUT');
  // Если фокус на кнопке, Enter/Пробел пусть нажмут её нативно.
  if ((code === 'Enter' || code === 'Space') && onButton) return;

  // M — быстрое переключение mute в любой сцене.
  if (code === 'KeyM' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    ensureAudioFromGesture();
    handleAction('toggle-mute', {});
    return;
  }

  switch (app.screen) {
    case 'menu': {
      if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        ensureAudioFromGesture();
        uiTick(820);
        goSelect();
      }
      break;
    }
    case 'select': {
      if (code === 'Escape') { event.preventDefault(); uiTick(520); goMenu(); break; }
      if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        ensureAudioFromGesture();
        if (isUnlocked(app.selectedSong)) startDialogue(app.selectedSong, app.difficulty);
        else showToast('Сначала победи в предыдущей песне!');
        break;
      }
      if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code)) { event.preventDefault(); moveSelection(-1); break; }
      if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code)) { event.preventDefault(); moveSelection(1); break; }
      if (code.startsWith('Digit') || code.startsWith('Numpad')) {
        const idx = Number(code.slice(-1)) - 1;
        const d = DIFFICULTY_ORDER[idx];
        if (d) {
          event.preventDefault();
          app.difficulty = d;
          ensureAudioFromGesture();
          uiTick(760 + idx * 90);
          renderSelect();
        }
      }
      break;
    }
    case 'dialogue': {
      if (code === 'Escape') { event.preventDefault(); uiTick(520); goSelect(); break; }
      if (code === 'Enter' || code === 'Space') { event.preventDefault(); ensureAudioFromGesture(); advanceDialogue(); break; }
      if (['Digit1', 'Digit2', 'Numpad1', 'Numpad2'].includes(code)) {
        event.preventDefault();
        ensureAudioFromGesture();
        chooseDialogue(Number(code.slice(-1)) - 1);
      }
      break;
    }
    case 'game': {
      const dir = KEY_TO_DIR[code] || KEY_BY_KEY[key];
      if (dir) {
        event.preventDefault();
        if (!event.repeat) handleLanePress(dir, false);
        break;
      }
      if (code === 'Escape' || code === 'KeyP') { event.preventDefault(); togglePause(); break; }
      if (code === 'KeyR') {
        const g = app.game;
        if (g && g.paused) {
          event.preventDefault();
          if (g.mix) startMix(g.songIndex);
          else startGame(g.songIndex, g.diff, 0, { ...app.runOpts, startBar: g.sectionBar || 0 });
        }
      }
      break;
    }
    case 'result': {
      if (code === 'Escape') { event.preventDefault(); uiTick(520); goSelect(); break; }
      if (code === 'Enter' || code === 'Space') { event.preventDefault(); ensureAudioFromGesture(); uiTick(760); triggerResultPrimary(); break; }
      if (code === 'KeyR') {
        const r = app.result;
        if (r) {
          event.preventDefault();
          if (r.mixEnd) startMix(0);
          else startGame(r.songIndex, r.difficulty, 0, { ...(r.opts || app.runOpts) });
        }
      }
      break;
    }
    case 'comic': {
      if (code === 'Enter' || code === 'Space') { event.preventDefault(); ensureAudioFromGesture(); uiTick(800); continueComic(); }
      else if (code === 'Escape') { event.preventDefault(); uiTick(520); goSelect(); }
      break;
    }
    case 'mix': {
      if (code === 'Enter' || code === 'Space') { event.preventDefault(); ensureAudioFromGesture(); uiTick(760); continueMix(); }
      else if (code === 'Escape') { event.preventDefault(); uiTick(520); stopMix(); }
      break;
    }
    case 'wardrobe':
    case 'achievements': {
      if (code === 'Escape') { event.preventDefault(); uiTick(520); goMenu(); }
      break;
    }
    default:
      break;
  }
});

document.addEventListener('visibilitychange', () => {
  const g = app.game;
  if (document.hidden) {
    if (g && app.screen === 'game' && !g.paused && !g.finished && !g.ending) togglePause(true);
    return;
  }
  // Вернулись на вкладку: если звук был прерван, возвращаем его (или ставим паузу).
  syncAudioUI();
  resumeIfInterrupted();
});
window.addEventListener('focus', () => { resumeIfInterrupted(); });
window.addEventListener('pageshow', () => { syncAudioUI(); resumeIfInterrupted(); });

/* ============================== ОТЛАДКА (только ?debug) ============================== */
function debugState() {
  const g = app.game;
  const t = g ? songTimeMs() : 0;
  return {
    screen: app.screen,
    selectedSong: app.selectedSong,
    difficulty: app.difficulty,
    audio: app.audio.ctx ? app.audio.ctx.state : null,
    audioSettings: {
      volume: app.audio.volume, muted: app.audio.muted, offsetMs: app.audio.offsetMs || 0,
      masterGain: app.audio.master ? Number(app.audio.master.gain.value.toFixed(3)) : null,
      effectiveGain: app.audio.muted ? 0 : app.audio.volume,
    },
    training: app.training,
    trainingSpeed: app.trainingSpeed,
    mods: { ...app.mods },
    mix: app.mix ? { ...app.mix } : null,
    comicSeen: !!app.progress.comicSeen,
    pendingStart: app.pendingStart,
    gateOpen: !!document.getElementById('audio-gate'),
    timeMs: Math.round(t),
    dialogue: app.dialogue ? { idx: app.dialogue.idx, mode: app.dialogue.mode, vibeTotal: app.dialogue.vibeTotal } : null,
    game: g ? {
      songId: g.song.id, songIndex: g.songIndex, paused: g.paused, ending: g.ending, hp: Number(g.hp.toFixed(2)),
      mood: Number(g.mood.toFixed(2)), combo: g.combo, maxCombo: g.maxCombo, score: g.score,
      stats: { ...g.stats }, pointer: g.pPointer, oppPointer: g.oppPointer, total: g.totalPlayer,
      autoMode: g.autoMode, durationMs: Math.round(g.compiled.durationMs),
      training: g.training, speed: g.speed, mix: g.mix, sectionBar: g.sectionBar, mods: { ...g.mods },
      settings: { missHp: g.settings.missHp, healPerfect: g.settings.healPerfect, healGood: g.settings.healGood, approachMs: Math.round(g.settings.approachMs), goodMs: g.settings.goodMs },
      domNotes: Array.from(document.querySelectorAll('.note')).slice(0, 8).map((el) => ({
        side: el.classList.contains('opp-note') ? 'opp' : 'player', dir: el.dataset.dir,
        y: el.style.getPropertyValue('--y'),
      })),
      next: g.playerNotes.slice(g.pPointer, g.pPointer + 3).map((n) => ({ timeMs: Math.round(n.timeMs), dir: n.dir })),
      nextOpp: g.oppNotes[g.oppPointer] ? { timeMs: Math.round(g.oppNotes[g.oppPointer].timeMs), dir: g.oppNotes[g.oppPointer].dir } : null,
      countdownLabel: g.refs && g.refs.countNum ? g.refs.countNum.textContent : null,
      countdownHidden: g.refs && g.refs.countdown ? g.refs.countdown.classList.contains('hidden') : null,
    } : null,
    result: app.result ? {
      win: app.result.win, reason: app.result.reason, score: app.result.score, accuracy: Number(app.result.accuracy.toFixed(4)),
      rank: app.result.rank, stats: { ...app.result.stats }, isFinal: app.result.isFinal, isBonus: !!app.result.isBonus,
      training: !!app.result.training, speed: app.result.speed || 1, mixEnd: !!app.result.mixEnd,
      mixSongs: app.result.mixSongs || 0, failBar: app.result.failBar || 0, sectionBar: app.result.sectionBar || 0,
      bonusUnlockedNow: !!app.result.bonusUnlockedNow, moodPct: Number(app.result.moodPct.toFixed(1)),
    } : null,
    progress: app.progress,
  };
}

// Небольшой служебный API для проверки игры (не показывается в интерфейсе).
window.__shaurma = {
    state: debugState,
    audio: app.audio,
    audioState() {
      return {
        ctx: app.audio.ctx ? app.audio.ctx.state : null,
        volume: app.audio.volume, muted: app.audio.muted,
        masterGain: app.audio.master ? app.audio.master.gain.value : null,
        paused: app.audio.intentionalPause,
        bus: !!app.audio.bus, playing: app.audio.playing,
        scheduled: app.audio.idx, totalEvents: app.audio.events.length,
      };
    },
    autoPlay(mode = 'perfect') {
      if (!app.game) return false;
      app.game.autoMode = mode;
      return true;
    },
    startGame(songIndex, diff = 'medium', vibe = 0, opts = {}) { return startGame(songIndex, diff, vibe, opts); },
    startMix(index = 0) { return startMix(index); },
    finish(win = true, opts = {}) {
      const g = app.game;
      if (!g) return false;
      if (opts.perfect) {
        g.stats.perfect = g.totalPlayer; g.stats.good = 0; g.stats.miss = 0;
        g.score = 60000; g.maxCombo = g.totalPlayer; g.hp = 80; g.mood = 50;
      }
      finishGame(g, win, win ? 'end' : 'hp');
      return true;
    },
    unlockAll() {
      app.progress.unlocked = MAIN_SONG_COUNT;
      app.progress.bonusUnlocked = true;
      for (const s of SONGS) { if (!s.bonus && !s.extra) app.progress.wins[s.id] = true; }
      saveProgress();
      return app.progress.unlocked;
    },
  press(dir) { handleLanePress(dir, true); },
};

renderMenu();





