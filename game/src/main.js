// main.js — Twin Pictures game logic: two pictures, a handful of hidden
// differences, a clock, a streak, hints, twelve scenes, four modes.

import { SCENES, applyDiff, diffSpot } from './scenes.js';
import { drawScene, W, H } from './art.js';
import { sfx, toggleMute } from './audio.js';

const $ = id => document.getElementById(id);
const DIFFS = { easy: { n: 5, time: 180, label: 'Easy' },
                normal: { n: 8, time: 150, label: 'Normal' },
                hard: { n: 12, time: 180, label: 'Hard' } };

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  scene: 0, diff: 'normal', mode: 'campaign',
  live: [], found: new Set(), score: 0, streak: 0, bestStreak: 0,
  misses: 0, hints: 3, timeLeft: 150, timeTotal: 150,
  playing: false, over: false, hintSpot: null, hintUntil: 0,
  flashes: [], particles: [], magnifier: false, mouse: null,
};

let progress = {};
try { progress = JSON.parse(localStorage.getItem('twin-pictures') || '{}'); } catch (e) { progress = {}; }
function saveProgress() {
  try { localStorage.setItem('twin-pictures', JSON.stringify(progress)); } catch (e) { /* private mode */ }
}

// A tiny seeded random, so the daily picture is the same all day.
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function start(sceneIdx, keepMode) {
  state.scene = ((sceneIdx % SCENES.length) + SCENES.length) % SCENES.length;
  const scene = SCENES[state.scene];
  let count = DIFFS[state.diff].n;
  let order = scene.diffs.map((d, i) => i);
  if (state.mode === 'daily') {
    const today = new Date();
    const seed = today.getFullYear() * 372 + (today.getMonth() + 1) * 31 + today.getDate();
    const rnd = seeded(seed);
    state.scene = Math.floor(rnd() * SCENES.length);
    order = SCENES[state.scene].diffs.map((d, i) => i)
      .sort(() => rnd() - 0.5);
    count = 8;
  }
  state.live = order.slice(0, count);
  state.found = new Set();
  state.score = 0; state.streak = 0; state.bestStreak = 0;
  state.misses = 0; state.hints = 3;
  state.timeTotal = state.mode === 'blitz' ? 60
    : state.mode === 'zen' ? 0 : DIFFS[state.diff].time;
  state.timeLeft = state.timeTotal;
  state.playing = true; state.over = false;
  state.hintSpot = null; state.flashes = []; state.particles = [];
  $('overlay').classList.add('hidden');
  syncHud(); markGallery();
}

function sceneNow() { return SCENES[state.scene]; }
function leftCount() { return state.live.length - state.found.size; }

function syncHud() {
  const scene = sceneNow();
  $('scene-name').textContent = scene.name;
  const modeLabel = { campaign: 'Campaign', daily: 'Daily picture ✦',
    blitz: 'Blitz — 60 seconds', zen: 'Zen — no clock' }[state.mode];
  $('scene-sub').textContent =
    `Level ${state.scene + 1} of 12 · ${modeLabel} · ${DIFFS[state.diff].label} · ${state.live.length} differences`;
  $('left-num').textContent = leftCount();
  $('score').textContent = state.score;
  $('streak').textContent = '×' + state.streak;
  $('misses').textContent = state.misses;
  $('hints-left').textContent = state.hints;
  $('hint').disabled = state.hints <= 0 || state.over;
  $('dots').innerHTML = state.live.map((_, i) =>
    `<span class="dot ${state.found.has(state.live[i]) ? 'found' : ''}">✓</span>`).join('');
  const t = Math.max(0, Math.ceil(state.timeLeft));
  $('time').textContent = state.mode === 'zen' ? '∞'
    : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('time').className = state.mode !== 'zen' && state.timeLeft <= 20 && !state.over ? 'low' : '';
  $('timefill').style.width = state.timeTotal
    ? `${Math.max(0, state.timeLeft / state.timeTotal * 100)}%` : '100%';
  document.querySelectorAll('#diff-pick button').forEach(b =>
    b.classList.toggle('on', b.dataset.diff === state.diff));
  document.querySelectorAll('#modes button').forEach(b =>
    b.classList.toggle('on', b.dataset.mode === state.mode));
}

// ---- drawing -------------------------------------------------------------
const panels = [$('left'), $('right')];
function drawPanel(canvas, isTwin, now) {
  const g = canvas.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  const scene = sceneNow();
  const liveSet = new Set(state.live);
  drawScene(g, scene, isTwin ? (e, i) => {
    const di = scene.diffs.findIndex(d => d[0] === i);
    return di >= 0 && liveSet.has(di) ? applyDiff(e, scene.diffs[di]) : e;
  } : null);

  // found markers: a green ring and a tick on both pictures
  for (const di of state.found) {
    const s = diffSpot(scene, scene.diffs[di]);
    g.beginPath(); g.arc(s.x, s.y, s.r * 0.72, 0, Math.PI * 2);
    g.strokeStyle = '#2fbf5a'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(s.x, s.y, s.r * 0.72, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.stroke();
    g.beginPath(); g.arc(s.x + s.r * 0.52, s.y - s.r * 0.52, 11, 0, Math.PI * 2);
    g.fillStyle = '#2fbf5a'; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(s.x + s.r * 0.52 - 5, s.y - s.r * 0.52);
    g.lineTo(s.x + s.r * 0.52 - 1, s.y - s.r * 0.52 + 4);
    g.lineTo(s.x + s.r * 0.52 + 6, s.y - s.r * 0.52 - 4);
    g.stroke();
  }
  // hint pulse
  if (state.hintSpot && now < state.hintUntil) {
    const s = state.hintSpot;
    const pulse = 1 + Math.sin(now / 160) * 0.14;
    g.beginPath(); g.arc(s.x, s.y, s.r * 0.95 * pulse, 0, Math.PI * 2);
    g.strokeStyle = '#ffb703'; g.lineWidth = 5; g.setLineDash([10, 7]); g.stroke();
    g.setLineDash([]);
  }
  // miss flashes
  state.flashes = state.flashes.filter(f => now - f.at < 650);
  for (const f of state.flashes) {
    if (f.twin !== isTwin) continue;
    const a = 1 - (now - f.at) / 650;
    g.strokeStyle = `rgba(228,60,44,${a})`; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(f.x - 13, f.y - 13); g.lineTo(f.x + 13, f.y + 13);
    g.moveTo(f.x + 13, f.y - 13); g.lineTo(f.x - 13, f.y + 13);
    g.stroke();
  }
  // sparkle particles on a find
  state.particles = state.particles.filter(p => now - p.at < 700);
  for (const p of state.particles) {
    const k = (now - p.at) / 700;
    g.globalAlpha = 1 - k;
    g.fillStyle = p.colour;
    g.beginPath();
    g.arc(p.x + p.vx * k * 46, p.y + p.vy * k * 46 - k * 22, 4.5 * (1 - k) + 1, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // magnifier lens follows the mouse when switched on
  if (state.magnifier && state.mouse && state.mouse.twin === isTwin) {
    const { x, y } = state.mouse, R = 74, zoom = 2.1;
    g.save();
    g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.clip();
    g.translate(x, y); g.scale(zoom, zoom); g.translate(-x, -y);
    drawScene(g, scene, isTwin ? (e, i) => {
      const di = scene.diffs.findIndex(d => d[0] === i);
      return di >= 0 && liveSet.has(di) ? applyDiff(e, scene.diffs[di]) : e;
    } : null);
    g.restore();
    g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2);
    g.strokeStyle = '#ffb703'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(x + R * 0.72, y + R * 0.72);
    g.lineTo(x + R * 1.08, y + R * 1.08);
    g.strokeStyle = '#8a5a3b'; g.lineWidth = 11; g.lineCap = 'round'; g.stroke();
  }
}

function frame(now) {
  drawPanel(panels[0], false, now);
  drawPanel(panels[1], true, now);
  requestAnimationFrame(frame);
}

// ---- play ----------------------------------------------------------------
function burst(x, y) {
  const colours = ['#ffb703', '#57cc7a', '#4cc9f0', '#ef6f9c'];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    state.particles.push({ x, y, vx: Math.cos(a), vy: Math.sin(a),
      at: performance.now(), colour: colours[i % 4] });
  }
}

function clickPicture(x, y, isTwin) {
  if (!state.playing || state.over) return;
  const scene = sceneNow();
  for (const di of state.live) {
    if (state.found.has(di)) continue;
    const s = diffSpot(scene, scene.diffs[di]);
    if (Math.hypot(x - s.x, y - s.y) <= s.r) {
      state.found.add(di);
      state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.score += 100 + (state.streak - 1) * 25;
      if (state.hintSpot && Math.hypot(s.x - state.hintSpot.x, s.y - state.hintSpot.y) < 4)
        state.hintSpot = null;
      burst(s.x, s.y);
      sfx.found(state.streak);
      if (leftCount() === 0) return finish(true);
      syncHud();
      return;
    }
  }
  state.misses++; state.streak = 0;
  state.score = Math.max(0, state.score - 25);
  if (state.mode !== 'zen') state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.flashes.push({ x, y, twin: isTwin, at: performance.now() });
  sfx.miss();
  syncHud();
  if (state.mode !== 'zen' && state.timeLeft <= 0) finish(false);
}

function useHint() {
  if (state.over || state.hints <= 0) return;
  const rest = state.live.filter(di => !state.found.has(di));
  if (!rest.length) return;
  const di = rest[Math.floor(Math.random() * rest.length)];
  state.hintSpot = diffSpot(sceneNow(), sceneNow().diffs[di]);
  state.hintUntil = performance.now() + 2600;
  state.hints--; state.score = Math.max(0, state.score - 50);
  sfx.hint(); syncHud();
}

function finish(won) {
  state.over = true; state.playing = false;
  let stars = 0;
  if (won) {
    const timeBonus = state.mode === 'zen' ? 0 : Math.ceil(state.timeLeft) * 5;
    state.score += timeBonus;
    stars = state.misses === 0 && state.hints === 3 ? 3
      : state.misses <= 3 ? 2 : 1;
    const key = sceneNow().name;
    if (!progress[key] || progress[key].stars < stars)
      progress[key] = { stars, score: state.score };
    saveProgress(); markGallery();
    sfx.win();
  } else sfx.lose();
  $('overlay-stars').textContent = won ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';
  $('overlay-title').textContent = won ? 'Picture complete!' : 'Out of time!';
  $('overlay-text').textContent = won
    ? `${sceneNow().name} solved · score ${state.score} · best streak ×${state.bestStreak} · ${state.misses} misses`
    : `${leftCount()} difference${leftCount() === 1 ? '' : 's'} still hiding in ${sceneNow().name}.`;
  $('next').style.display = won ? '' : 'none';
  $('overlay').classList.remove('hidden');
  syncHud();
}

// ---- gallery -------------------------------------------------------------
function buildGallery() {
  const gal = $('gallery');
  gal.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const b = document.createElement('button');
    b.className = 'thumb'; b.dataset.scene = i;
    const c = document.createElement('canvas');
    c.width = 224; c.height = 168;
    const g = c.getContext('2d');
    g.setTransform(224 / W, 0, 0, 168 / H, 0, 0);
    drawScene(g, scene, null);
    const name = document.createElement('div');
    name.className = 'tname'; name.textContent = scene.name;
    const stars = document.createElement('div');
    stars.className = 'tstars'; stars.dataset.stars = i;
    b.append(c, name, stars);
    b.addEventListener('click', () => { sfx.click(); state.mode = 'campaign'; start(i); });
    gal.appendChild(b);
  });
  markGallery();
}
function markGallery() {
  document.querySelectorAll('.thumb').forEach((b, i) => {
    b.classList.toggle('current', i === state.scene);
    const st = (progress[SCENES[i].name] || {}).stars || 0;
    b.querySelector('.tstars').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
  });
}

// ---- wiring --------------------------------------------------------------
panels.forEach((canvas, idx) => {
  const pos = ev => {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * W,
             y: (ev.clientY - r.top) / r.height * H, twin: idx === 1 };
  };
  canvas.addEventListener('click', ev => { const p = pos(ev); clickPicture(p.x, p.y, p.twin); });
  canvas.addEventListener('mousemove', ev => { state.mouse = pos(ev); });
  canvas.addEventListener('mouseleave', () => { state.mouse = null; });
});
$('hint').addEventListener('click', useHint);
$('again').addEventListener('click', () => start(state.scene));
$('next').addEventListener('click', () => start(state.scene + 1));
document.querySelectorAll('#diff-pick button').forEach(b =>
  b.addEventListener('click', () => { state.diff = b.dataset.diff; start(state.scene); }));
document.querySelectorAll('#modes button').forEach(b =>
  b.addEventListener('click', () => { state.mode = b.dataset.mode; start(state.scene); }));
$('mute').addEventListener('click', () => { $('mute').textContent = toggleMute() ? '✕' : '♪'; });
addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'z') state.magnifier = !state.magnifier;
  else if (k === 'n') start(state.scene + 1);
  else if (k === 'm') $('mute').click();
  else if (k === '1') { state.diff = 'easy'; start(state.scene); }
  else if (k === '2') { state.diff = 'normal'; start(state.scene); }
  else if (k === '3') { state.diff = 'hard'; start(state.scene); }
});

setInterval(() => {
  if (!state.playing || state.over || state.mode === 'zen' || shot) return;
  state.timeLeft -= 0.25;
  if (state.timeLeft <= 0) { state.timeLeft = 0; syncHud(); finish(false); }
  else syncHud();
}, 250);

// ---- screenshot presets: real states of the real game, frozen ------------
function preset(sceneIdx, diff, mode, foundCount, opts) {
  state.diff = diff; state.mode = mode;
  start(sceneIdx);
  state.live.slice(0, foundCount).forEach(di => state.found.add(di));
  Object.assign(state, opts || {});
  if (opts && opts.hintAt !== undefined) {
    const di = state.live[opts.hintAt];
    state.hintSpot = diffSpot(sceneNow(), sceneNow().diffs[di]);
    state.hintUntil = performance.now() + 1e9;
  }
  syncHud(); markGallery();
}

buildGallery();
if (shot === 'cover') {
  progress = { 'Harbor Dawn': { stars: 2 }, 'Village Market': { stars: 3 },
    'Mountain Cabin': { stars: 1 } };
  preset(0, 'normal', 'campaign', 4,
    { score: 1450, streak: 4, bestStreak: 4, misses: 1, hints: 2, timeLeft: 97 });
} else if (shot === 'reef') {
  progress = { 'Harbor Dawn': { stars: 3 }, 'Village Market': { stars: 3 },
    'Mountain Cabin': { stars: 2 }, 'Desert Oasis': { stars: 2 },
    'Rainy City': { stars: 1 }, 'Farm Morning': { stars: 3 } };
  preset(6, 'hard', 'campaign', 5,
    { score: 1625, streak: 3, bestStreak: 5, misses: 2, hints: 2, timeLeft: 121 });
} else if (shot === 'blitz') {
  progress = { 'Harbor Dawn': { stars: 3 }, 'Village Market': { stars: 2 } };
  preset(3, 'normal', 'blitz', 6,
    { score: 1275, streak: 6, bestStreak: 6, misses: 0, hints: 3, timeLeft: 23, hintAt: 7 });
} else if (shot === 'win') {
  progress = { 'Harbor Dawn': { stars: 3 }, 'Village Market': { stars: 3 },
    'Mountain Cabin': { stars: 2 }, 'Desert Oasis': { stars: 3 },
    'Rainy City': { stars: 2 }, 'Farm Morning': { stars: 3 },
    'Underwater Reef': { stars: 2 } };
  preset(7, 'normal', 'campaign', 8,
    { score: 0, streak: 8, bestStreak: 8, misses: 1, hints: 3, timeLeft: 64 });
  state.score = 2100;
  finish(true);
} else {
  start(0);
}
requestAnimationFrame(frame);
