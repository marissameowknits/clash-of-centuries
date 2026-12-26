// Battle of the Greats: the playable paper fight (a test, separate from the real game)
{
const $ = q => document.querySelector(q), cv = $('#c'), cx = cv.getContext('2d');
const FLOOR = 660, GS = .86, PXU = .888, FXU = 1.2;         // floor height, fighter size, pixels per unit on the sheets
const WHO = {      // everyone in the game: name, short name, she or he, home, small power, full power
  caesar: ['Julius Caesar', 'Caesar', 'He', 'rome', 'spear', 'legion'], cleo: ['Cleopatra', 'Cleopatra', 'She', 'nile', 'asp', 'wave'], joan: ['Joan of Arc', 'Joan', 'She', 'castle', 'fire', 'blaze'],
  tomoe: ['Tomoe Gozen', 'Tomoe', 'She', 'snow', 'arrow', 'rain'], musa: ['Mansa Musa', 'Musa', 'He', 'mali', 'coin', 'dune'], leo: ['Leonardo da Vinci', 'Leonardo', 'He', 'hall', 'glider', 'tank'], curac: ['The Narrator', 'the Narrator', 'He', 'throne', 'blob', 'hand']};
const CAST = ['caesar', 'cleo', 'joan', 'tomoe', 'musa', 'leo'], NAME = {}, FULL = {}; for (const k in WHO) { FULL[k] = WHO[k][0]; NAME[k] = WHO[k][1]; }
const V = 2;      // release number, so phones keep the files they already have
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u), rnd = (a, b) => a + Math.random() * (b - a);
const IMG = {};
let W = 1280, H = 720, VA = 16 / 9, mode = 'load', me = 'caesar', level = 1, clock = 0, portrait = false, short = false;

// ---------- moves: [drawing, ticks], when it hits, where it hits, and what it does ----------
const MV = {
  punch: {f: [['punch0', 3], ['punch1', 5], ['punch2', 4], ['punch3', 4]], on: 3, off: 8, box: [40, 178, 215, 300], dmg: 5, stun: 15, push: 5, hit: 'hit', word: 'crack', snd: 'punch', next: ['punch2', 'kick', 'slash', 'power']},
  punch2: {f: [['punch20', 3], ['punch21', 5], ['punch22', 4], ['punch23', 5]], on: 3, off: 8, box: [30, 165, 210, 345], dmg: 6, stun: 17, push: 6, hit: 'hit', word: 'crack', snd: 'punch', next: ['kick', 'slash', 'power']},
  kick: {f: [['kick0', 5], ['kick1', 6], ['kick2', 5], ['kick3', 6]], on: 5, off: 11, box: [40, 205, 120, 240], dmg: 8, stun: 19, push: 10, hit: 'gut', word: 'thud', snd: 'kick', next: ['slash', 'power']},
  slash: {f: [['slash0', 5], ['slash1', 7], ['slash2', 5], ['slash3', 6], ['slash4', 6], ['slash5', 6]], on: 12, off: 18, box: [30, 262, 130, 320], dmg: 14, stun: 26, push: 13, hit: 'hit', word: 'slash', snd: 'slash', arc: true, down: true, next: ['power']},
  low: {f: [['low0', 5], ['low1', 7], ['low2', 7]], on: 5, off: 11, box: [40, 205, 0, 80], dmg: 7, stun: 20, push: 6, hit: 'gut', word: 'thud', snd: 'kick', trip: true, next: ['power']},
  air: {f: [['air0', 4], ['air1', 30]], on: 4, off: 26, box: [20, 185, 60, 200], dmg: 9, stun: 22, push: 9, hit: 'hit', word: 'thud', snd: 'kick', next: []},
  cast: {f: [['cast0', 10], ['cast1', 8], ['cast2', 16]], shoot: 11, dmg: 11, next: []},
  super: {f: [['super0', 14], ['super1', 22], ['super2', 34]], shoot: 38, dmg: 0, next: []}
};
for (const m of Object.values(MV)) m.len = m.f.reduce((a, q) => a + q[1], 0);

// ---------- what the Narrator writes, and what it does if he finishes ----------
const LINES = [
  {id: 'stone', t: (a, b) => `And then ${b} felt nothing.`, d: 'She feels half your hits'},
  {id: 'weak', t: (a, b) => `Then ${a}’s arm grew heavy.`, d: 'Your hits are weaker'},
  {id: 'flood', t: () => 'Then the ink began to rise.', d: 'Jump. The ink burns you'},
  {id: 'dark', t: () => 'And then the light went out.', d: 'He took the light'},
  {id: 'heal', t: (a, b) => `But ${b} stood tall again.`, d: 'He wrote the wounds away'}
];
let bag = [], nar = null, narIn = 0, curse = null;

let P = null, E = null, shots = [], fx = [], bits = [], words = [], hold = 0, shake = 0, round = 1, wins = [0, 0], timer = 60, phase = '', ph = 0, camX = 640, camZ = 1, stage = 'nile', flash = 0, result = null;
const key = {}, tap = {};

function fighter(who, inked, x, face) {
  return {who, sheet: inked ? who + '_ink' : who, inked, boss: who === 'curac', x, y: 0, vx: 0, vy: 0, face, hp: 100, show: 100, gauge: inked ? 20 : 50, st: 'idle', n: 0, mv: null, hitYet: false, queued: '', stun: 0, guard: 100, an: 'idle0', combo: 0, comboT: 0, ink: 0, wait: 0, plan: '', planT: 0, taken: 0, flat: 0, freed: 0, inv: 0};
}
const busy = f => ['move', 'dash', 'stun', 'fall', 'down', 'rise', 'dizzy', 'end'].includes(f.st);
const air = f => f.y > 0;
function set(f, st) { f.st = st; f.n = 0; }
function go(f, m) {
  if (m === 'power') {
    if (f.gauge >= 100) { f.gauge = 0; m = 'super'; hold = 26; flash = 10; Snd.play('big'); }
    else if (f.gauge >= 25 && !shots.some(s => s.by === f)) { f.gauge -= 25; m = 'cast'; Snd.play('cast'); }
    else return false;
  } else Snd.play('swing');
  f.mv = MV[m]; f.mvName = m; f.hitYet = false; f.queued = ''; set(f, 'move');
  if (!air(f)) f.vx = m === 'slash' ? f.face * 5 : m === 'kick' ? f.face * 2.5 : f.face * 1.5;
  return true;
}

// ---------- one tick of a fighter, driven by c = {x, up, down, block, punch, kick, slash, power} ----------
function step(f, o, c) {
  f.n++;
  if (f.comboT > 0 && --f.comboT === 0) f.combo = 0;
  if (f.inv > 0) f.inv--;
  f.guard = Math.min(100, f.guard + .12);
  f.gauge = Math.min(100, f.gauge + .035);
  const slow = curse && curse.id === 'flood' && f === P && !air(f) ? .55 : 1;
  if (!busy(f)) {
    if (!air(f)) f.face = o.x >= f.x ? 1 : -1;
    const act = c.power ? 'power' : c.slash ? 'slash' : c.kick ? (c.down && !air(f) ? 'low' : 'kick') : c.punch ? 'punch' : '';
    if (act && air(f)) { if (act !== 'power') go(f, 'air'); }
    else if (act && go(f, act)) { /* started */ }
    else if (air(f)) { f.an = f.vy > 3 ? 'jump0' : f.vy > -4 ? 'jump1' : 'jump2'; f.vx += c.x * .25; f.vx = clamp(f.vx, -8, 8); }
    else if (c.dash) { f.dir = c.dash; set(f, 'dash'); f.inv = c.dash === f.face ? 0 : 9; Snd.play('jump'); puff(f.x, 'dust'); }
    else if (c.up) { f.vy = 17.5; f.y = 1; f.vx = c.x * 6.4 * slow; Snd.play('jump'); set(f, 'idle'); puff(f.x, 'dust'); }
    else if (c.block) { f.vx *= .6; set(f, 'block'); f.an = c.down ? 'lowblock0' : 'block0'; }
    else if (c.down) { f.vx *= .6; if (f.st !== 'crouch') set(f, 'crouch'); f.an = f.n < 5 ? 'crouch0' : 'crouch1'; }
    else if (Math.abs(c.x) > .3) {
      if (f.st !== 'walk') set(f, 'walk');
      const on = Math.sign(c.x) === f.face; f.vx = Math.sign(c.x) * (on ? 5.2 : 4.1) * slow;
      const k = Math.floor(f.n / 5) % 8; f.an = 'walk' + (on ? k : 7 - k);
    } else { f.vx *= .6; if (f.st !== 'idle') set(f, 'idle'); f.an = 'idle' + Math.floor(f.n / 9) % 8; }
  } else if (f.st === 'dash') { f.an = f.dir === f.face ? 'dash0' : 'back0'; f.vx = f.dir * (f.dir === f.face ? 13 : 10.5) * (1 - f.n / 30); if (f.n > 13) set(f, 'idle'); for (const k of ['power', 'slash', 'kick', 'punch']) if (c[k] && f.n > 4) { go(f, k); break; } }
  else if (f.st === 'move') {
    let q = f.n, i = 0; while (i < f.mv.f.length - 1 && q > f.mv.f[i][1]) q -= f.mv.f[i++][1];
    f.an = f.mv.f[i][0];
    if (!air(f)) f.vx *= .86;
    for (const k of ['power', 'slash', 'kick', 'punch']) if (c[k]) f.queued = k === 'punch' && f.mvName === 'punch' ? 'punch2' : k;
    if (f.mv.arc && f.n === f.mv.on) fx.push({k: 'arc', n: 0, x: f.x + f.face * 70, y: FLOOR - f.y - 235, d: f.face, by: f});
    if (f.mv.box && f.n > f.mv.on && f.n <= f.mv.off && !f.hitYet) {
      const b = f.mv.box, x0 = f.x + f.face * b[0], x1 = f.x + f.face * b[1], low = f.y + b[2], high = f.y + b[3];
      const tall = o.y + (o.an.startsWith('crouch') || o.an.startsWith('low') ? 215 : o.st === 'down' ? 0 : 320);
      if (Math.max(x0, x1) > o.x - 46 && Math.min(x0, x1) < o.x + 46 && high > o.y && low < tall && !['down', 'fall', 'rise', 'end'].includes(o.st) && !o.inv) { f.hitYet = true; strike(f, o, f.mv, o.x - f.face * 26, FLOOR - clamp((Math.max(low, o.y) + Math.min(high, tall)) / 2, 40, 420)); }
    }
    if (f.mv.shoot === f.n) shoot(f);
    if (f.hitYet && f.queued && f.mv.next.includes(f.queued) && f.n > f.mv.on + 5) { if (go(f, f.queued)) return; f.queued = ''; }
    if (f.n >= f.mv.len) set(f, 'idle');
  } else if (f.st === 'stun') { f.vx *= .84; f.an = f.how + (f.n < f.stun * .55 ? 0 : 1); if (f.n >= f.stun && !air(f)) set(f, 'idle'); }
  else if (f.st === 'fall') { f.an = f.vy > 2 ? 'fall0' : 'fall1'; }
  else if (f.st === 'down') { f.vx *= .8; f.an = 'fall2'; if (f.n > 26 && f.hp > 0) { set(f, 'rise'); f.inv = 34; } }
  else if (f.st === 'rise') { f.an = f.n < 9 ? 'rise0' : 'rise1'; if (f.n > 18) set(f, 'idle'); }
  else if (f.st === 'dizzy') { f.vx *= .8; f.an = 'dizzy' + Math.floor(f.n / 9) % 4; if (f.n > f.stun) set(f, 'idle'); }
  if (air(f) || f.vy > 0) {
    f.y += f.vy; f.vy -= .92;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0; Snd.play('land'); puff(f.x, 'dust');
      if (f.st === 'fall') { set(f, 'down'); shake = 8; } else if (f.st === 'move' && f.mvName === 'air') set(f, 'idle');
    }
  }
  f.x += f.vx;
  if (Math.abs(f.vx) < .05) f.vx = 0;
  if (f.st === 'block' && !c.block) set(f, 'idle');
}
function hurt(a, o, dmg) {
  if (curse) { if (curse.id === 'stone' && o === E) dmg *= .5; if (curse.id === 'weak' && a === P) dmg *= .55; }
  if (a === E) dmg *= [.6, .98, 1.12][level] * (story ? .82 + .06 * story.i : 1);
  o.hp = Math.max(0, o.hp - dmg); return dmg;
}
function strike(a, o, m, x, y, d = a.face, ax = a.x) {      // d is the way the blow travels
  const facing = Math.sign(ax - o.x) === o.face || ax === o.x;
  if (o.st === 'block' && facing) {
    o.guard -= m.dmg * 2.6; hurt(a, o, m.dmg * .08); o.vx = -o.face * m.push * .7; if (d === a.face && !shots.some(s => s.m === m)) a.vx = -a.face * 3;
    o.an = o.an === 'lowblock0' ? 'lowblock0' : 'block1'; o.n = 0; hold = 4; Snd.play('block'); fx.push({k: 'guard', n: 0, x, y}); say('block', x, y - 50); o.gauge = Math.min(100, o.gauge + 3);
    if (o.guard <= 0) { o.guard = 100; o.stun = 60; set(o, 'dizzy'); }
    return;
  }
  const n = a.comboT > 0 ? a.combo + 1 : 1; a.combo = n; a.comboT = 50;
  hurt(a, o, m.dmg * Math.max(.5, 1 - (n - 1) * .1));
  a.gauge = Math.min(100, a.gauge + m.dmg * .9 + 2); o.gauge = Math.min(100, o.gauge + m.dmg * .5);
  hold = m.dmg > 10 ? 9 : 5; shake = m.dmg > 10 ? 12 : 6;
  Snd.play(m.snd || 'kick');
  fx.push({k: 'burst', n: 0, x, y, s: .55 + m.dmg * .035}); say(m.word || 'thud', x + rnd(-20, 20), y - 70);
  scatter(x, y, o.inked || o.boss ? 'ink' : 'fire', 8 + m.dmg, d); if (o.inked || o.boss) fx.push({k: 'ink', n: 0, x, y, s: .6 + m.dmg * .04});
  if (navigator.vibrate && (o === P || m.dmg > 10)) try { navigator.vibrate(o === P ? 45 : 25); } catch (e) { /* no vibration here */ }
  o.queued = ''; o.mv = null;
  if (a === P && nar && !nar.cut) { nar.got++; if (nar.got >= nar.need) crossOut(); }
  if (o.hp <= 0 || m.launch || (m.down && n > 1) || m.trip || air(o)) { set(o, 'fall'); o.vy = o.hp <= 0 ? 13 : m.trip ? 7 : 11; o.y = Math.max(o.y, 1); o.vx = d * (m.trip ? 3 : 8); }
  else { set(o, 'stun'); o.stun = m.stun; o.how = m.hit || 'hit'; o.vx = d * m.push; }
}
// every power: how wide and tall it is, its drawings, how big they are drawn, and whether it runs along the ground
const POW = {
  spear: {r: 62, h: 24, f: 1, z: .7, small: 1}, asp: {r: 62, h: 24, f: 4, z: 1.2, small: 1}, fire: {r: 58, h: 110, f: 4, z: .74, small: 1, back: 1}, arrow: {r: 50, h: 20, f: 1, z: .86, small: 1}, coin: {r: 30, h: 34, f: 4, z: 1, small: 1}, glider: {r: 64, h: 60, f: 2, z: .82, small: 1}, blob: {r: 46, h: 44, f: 3, z: .78, small: 1},
  leg: {r: 44, h: 260, f: 4, z: 1.02, back: 1}, wave: {r: 150, h: 300, f: 4, z: .84, back: 1, big: 1}, dune: {r: 150, h: 280, f: 4, z: .84, back: 1, big: 1}, blaze: {r: 120, h: 270, f: 4, z: .56, back: 1, big: 1}, tank: {r: 130, h: 240, f: 4, z: .78, back: 1, big: 1}, rain: {r: 40, h: 60, f: 1, z: .8}, hand: {r: 105, h: 300, f: 1, z: .62}
};
function shoot(f) {
  const d = f.face, o = f === P ? E : P, kind = WHO[f.who][f.mvName === 'cast' ? 4 : 5], add = (k, x, y, vx, m, more = {}) => shots.push({by: f, k, x, y, vx, d, n: 0, hp: 1, m, ...more}), X = f.x + d * 110;
  if (kind === 'spear') add('spear', X, 235, d * 14, {dmg: 11, stun: 22, push: 9, hit: 'hit', word: 'crack'});
  if (kind === 'asp') add('asp', X, 34, d * 8.5, {dmg: 11, stun: 22, push: 9, hit: 'gut', word: 'thud', trip: true});
  if (kind === 'fire') { Snd.play('burn'); add('fire', X, 0, d * 7.5, {dmg: 12, stun: 24, push: 9, hit: 'gut', word: 'whoosh'}); }
  if (kind === 'arrow') add('arrow', X, 225, d * 19, {dmg: 9.5, stun: 20, push: 7, hit: 'hit', word: 'crack'});
  if (kind === 'coin') for (let i = 0; i < 3; i++) add('coin', X - d * i * 46, 205, d * 11.5, {dmg: 4.6, stun: 17, push: 5, hit: i % 2 ? 'gut' : 'hit', word: 'clink'}, {vy: (i - 1) * 1.1});
  if (kind === 'glider') add('glider', X, 250, d * 8.5, {dmg: 12, stun: 24, push: 10, hit: 'hit', word: 'crack'}, {sway: 60});
  if (kind === 'blob') { Snd.play('ink'); add('blob', X, 190, d * 9.5, {dmg: 11, stun: 22, push: 9, hit: 'gut', word: 'splash'}); }
  if (f.mvName === 'cast') return;
  shake = 14; Snd.play({legion: 'march', wave: 'ink', dune: 'march', tank: 'march', blaze: 'burn', rain: 'cast', hand: 'ink'}[kind]);
  if (kind === 'legion') for (let i = 0; i < 5; i++) add('leg', f.x - d * (420 + i * 105), 0, d * 13, {dmg: 7.5, stun: 22, push: 12, hit: i % 2 ? 'gut' : 'hit', word: 'crack', launch: i > 3}, {n: i * 3});
  if (['wave', 'dune', 'blaze', 'tank'].includes(kind)) add(kind, f.x - d * 560, 0, d * (kind === 'tank' ? 10 : 11.5), {dmg: 9, stun: 24, push: 11, hit: 'hit', word: {wave: 'splash', dune: 'clink', blaze: 'whoosh', tank: 'clang'}[kind], snd: 'slash'}, {hp: 4});
  if (kind === 'rain') for (let i = 0; i < 9; i++) { const vx = d * 5, h = 520 + i * 95; add('rain', o.x + ((i * 53) % 190 - 95) - vx * (h - 160) / 15, h, vx, {dmg: 6.2, stun: 24, push: 4, hit: i % 2 ? 'gut' : 'hit', word: 'crack', launch: i > 7}, {vy: -15}); }
  if (kind === 'hand') add('hand', o.x, 0, 0, {dmg: 30, stun: 30, push: 10, hit: 'gut', word: 'splash', snd: 'slash', trip: true}, {aim: o});
}
function stepShots() {
  for (const s of shots) {
    const w = POW[s.k], o = s.by === P ? E : P; s.n++; s.x += s.vx; if (s.vy) s.y += s.vy; if (s.cool > 0) s.cool--;
    if (s.sway) s.y = 210 + s.sway * Math.cos(s.n * .09);
    if (s.k === 'hand') { if (s.n < 30) s.x += (s.aim.x - s.x) * .2; if (s.n === 52) { shake = 16; Snd.play('big'); scatter(s.x, FLOOR - 30, 'ink', 24, 1); } if (s.n > 92) s.hp = 0; if (s.n < 50 || s.n > 57) continue; }
    if (s.k === 'rain' && s.y < 0) { s.y = 0; s.vx = 0; s.vy = 0; s.done = true; if (s.n > 90) s.hp = 0; }
    if (w.small) for (const q of shots) if (q !== s && q.by !== s.by && POW[q.k].small && Math.abs(q.x - s.x) < 70 && q.hp > 0 && s.hp > 0 && Math.abs(q.y - s.y) < 70) { q.hp = s.hp = 0; fx.push({k: 'burst', n: 0, x: s.x, y: FLOOR - s.y - 20, s: .8}); say('clang', s.x, FLOOR - s.y - 90); Snd.play('block'); }
    const tall = o.an.startsWith('crouch') || o.an.startsWith('low') ? 205 : 320, top = s.y + w.h;
    if (s.done) s.cool = 99;
    if (s.hp > 0 && !s.cool && Math.abs(s.x - o.x) < w.r + 30 && o.y < top && s.y < o.y + tall && !['down', 'rise', 'end'].includes(o.st) && !o.inv && (o.st !== 'fall' || w.big && o.hp > 0)) {
      s.hp--; s.cool = 13; s.m.launch = s.m.launch || w.big && s.hp === 0;
      if (o.st !== 'block') o.face = -s.d;
      strike(s.by, o, s.m, o.x, FLOOR - Math.max(s.y || 180, 60), s.d, s.x - s.d * 60);
      if (s.k === 'leg' || s.k === 'hand' || s.k === 'rain') { s.hp = s.k === 'rain' ? 0 : 1; s.done = true; }
    }
  }
  shots = shots.filter(s => s.hp > 0 && s.x > -700 && s.x < 1980 && s.n < 240);
}
function drawShot(q) {
  const w = POW[q.k]; cx.save();
  if (q.k === 'hand') { const g = clamp(q.n / 30, 0, 1); cx.globalAlpha = clamp((92 - q.n) / 14, 0, 1); cx.save(); cx.translate(q.x, FLOOR + 8); cx.scale(g, g); part('fx', 'pool', 0, 0, FXU); cx.restore(); if (q.n > 42) { const y = q.n < 52 ? -760 * (1 - ((q.n - 42) / 10) ** 2) : 0; cx.translate(q.x, FLOOR - 40 + y); part('fx', 'hand', 0, 0, w.z * FXU * .8); } cx.restore(); return; }
  cx.translate(q.x, FLOOR - q.y + (w.big ? 24 : w.back ? 6 : 0)); cx.scale(q.d, 1); if (q.k === 'rain') cx.rotate(q.done ? 1.1 : 1.25);
  part('fx', q.k === 'rain' ? 'arrow' : q.k + (w.f > 1 ? Math.floor(q.n / (q.k === 'glider' ? 9 : 5)) % w.f : ''), 0, 0, w.z); cx.restore();
}

// ---------- small paper things that fly around ----------
function puff(x, k) { fx.push({k, n: 0, x, y: FLOOR + 6}); }
function say(k, x, y) { if (words.length > 3) words.shift(); words.push({k, x, y, n: 0, r: rnd(-.16, .16)}); }
function scatter(x, y, k, n, d) {
  const C = k === 'ink' ? ['#1b0826', '#2c1044', '#5a2a86'] : ['#e9892c', '#f0bd55', '#b8351f'];
  for (let i = 0; i < n; i++) bits.push({x, y, vx: rnd(-3, 7) * d + rnd(-3, 3), vy: rnd(-11, 2), s: rnd(4, 11), a: rnd(0, 6), va: rnd(-.3, .3), c: C[i % 3], n: 0, ink: k === 'ink'});
}
function crossOut() {
  nar.cut = 1; nar.n2 = 0; Snd.play('burn'); say('crossed', camX, 330); words[words.length - 1].big = 1;
  P.gauge = Math.min(100, P.gauge + 30); flash = 8;
  if (!['fall', 'down', 'end'].includes(E.st) && E.hp > 0 && !air(E)) { E.stun = 75; set(E, 'dizzy'); }
}
function narrator() {
  if (curse && --curse.t <= 0) curse = null;
  if (curse && curse.id === 'flood' && !air(P) && P.hp > 1 && phase === 'fight') P.hp = Math.max(1, P.hp - .035);
  if (nar) {
    nar.n++;
    if (nar.cut) { if (++nar.n2 > 70) { nar = null; narIn = 620; } return; }
    const was = Math.floor((nar.n - 1) / nar.dur * nar.txt.length), now = Math.floor(nar.n / nar.dur * nar.txt.length);
    if (now > was && nar.n < nar.dur && now % 2) Snd.play('quill');
    if (nar.n === nar.dur) {
      Snd.play('ink'); shake = 10; const L = nar.line;
      if (L.id === 'heal') { E.hp = Math.min(100, E.hp + 16); fx.push({k: 'ink', n: 0, x: E.x, y: FLOOR - 190, s: 1.6}); } else curse = {id: L.id, t: 400, d: L.d};
      if (L.id === 'stone') curse.d = WHO[E.who][2] + ' feels half your hits';
    }
    if (nar.n > nar.dur + 60) { nar = null; narIn = E.boss ? 420 : 780; }
  } else if (--narIn <= 0 && P.hp > 0 && E.hp > 0) {
    if (!bag.length) bag = LINES.slice().sort(() => Math.random() - .5);
    let L = bag.pop(); if (L.id === 'heal' && E.hp > 80) L = LINES[Math.floor(Math.random() * 4)];
    nar = {line: L, txt: L.t(NAME[P.who], NAME[E.who]), n: 0, dur: [420, 360, 310][level] - (E.boss ? 40 : 0), need: 3, got: 0, cut: 0};
  }
}

// ---------- the other fighter's mind ----------
function think(f, o) {
  const c = {x: 0}, d = Math.abs(o.x - f.x), to = Math.sign(o.x - f.x), R = [.25, .62, .85][level];
  if (--f.planT <= 0) {
    const r = Math.random(); f.planT = Math.round(rnd(14, 34) * [1.7, 1.1, .7][level]); f.did = false;
    if (f.gauge >= 100 && d < 620 && r < .5) f.plan = 'power';
    else if (d > 330) f.plan = r < .2 * (1 + R) && f.gauge >= 25 ? 'power' : r < .34 ? 'leap' : r < .9 ? 'near' : 'wait';
    else if (d > 190) f.plan = r < .30 ? 'slash' : r < .72 ? 'near' : r < .84 ? 'back' : 'leap';
    else f.plan = r < .30 ? 'punch' : r < .48 ? 'kick' : r < .58 ? 'low' : r < .70 ? 'slash' : r < .84 ? 'guard' : 'back';
  }
  const danger = o.st === 'move' && o.mv && o.mv.box && o.n <= o.mv.off && d < o.mv.box[1] + 70 || shots.some(s => s.by === o && Math.sign(f.x - s.x) === s.d && Math.abs(s.x - f.x) < 260 || s.by === o && (s.k === 'rain' || s.k === 'hand') && Math.abs(s.x - f.x) < 150);
  if (danger) { if (!f.saw) { f.saw = 1; f.dodge = Math.random() < R * .8; } } else f.saw = 0;
  if (danger && f.dodge) { c.block = true; return c; }
  const once = k => { if (!f.did) { c[k] = true; f.did = true; } };
  if (f.plan === 'near') c.x = d > 130 ? to : 0; else if (f.plan === 'back') c.x = -to; else if (f.plan === 'guard') c.block = true;
  else if (f.plan === 'leap') { c.x = to; if (!f.did) { c.up = true; f.did = true; } if (air(f) && f.vy < 2 && d < 230) c.kick = true; }
  else if (f.plan === 'low') { c.down = true; once('kick'); } else if (['punch', 'kick', 'slash', 'power'].includes(f.plan)) once(f.plan);
  if (f.st === 'move' && f.hitYet && !f.queued && Math.random() < R * .16) c[['punch', 'kick', 'slash'][Math.floor(Math.random() * 3)]] = true;
  return c;
}
function mine() {
  if (window.paperFight.bot) return window.paperFight.bot();
  const c = {x: (key.right ? 1 : 0) - (key.left ? 1 : 0) || stick.x, up: key.up || stick.y < -.55, down: key.down || stick.y > .5, block: key.block};
  for (const k of ['punch', 'kick', 'slash', 'power']) { c[k] = tap[k] > 0; if (tap[k] > 0) tap[k]--; }
  const side = Math.abs(c.x) > .6 ? Math.sign(c.x) : 0; mine.t = (mine.t || 0) + 1;
  if (side && side !== mine.side) { if (side === mine.last && mine.t < 17) c.dash = side; mine.last = side; mine.t = 0; } mine.side = side;
  if (c.up) { if (mine.up) c.up = false; mine.up = true; } else mine.up = false;
  if (P.st === 'move' || !busy(P)) for (const k of ['punch', 'kick', 'slash', 'power']) if (c[k]) tap[k] = 0;
  return c;
}

// ---------- rounds ----------
let story = null, foe = 'cleo', pick = 'caesar', mood = 'menu';
const Save = {get: () => { try { return JSON.parse(localStorage.getItem('botg-paper') || 'null'); } catch (e) { return null; } }, set: v => { try { localStorage.setItem('botg-paper', JSON.stringify(v)); } catch (e) { /* not kept */ } }};
async function begin(who, vs) {
  me = who; foe = vs; stage = WHO[vs][3]; wins = [0, 0]; round = 1; result = null; bag = []; Snd.start();
  $('#menu').hidden = true; $('#load').hidden = false; $('#load h1').textContent = `${FULL[who]} and ${FULL[vs]}`; $('#lt').textContent = 'Cutting out the paper'; mode = 'load';
  const keep = [who, vs === 'curac' ? vs : vs + '_ink', stage, 'fx', 'nile'];
  for (const k in IMG) if (!keep.some(n => k.replace(/_?\d$/, '') === n)) delete IMG[k];
  try { await need([...sheets(who), ...sheets(keep[1]), ...scene(stage)]); } catch (e) { $('#lt').textContent = `A drawing did not load (${e.message}). Check your connection, then tap here.`; $('#load').onclick = () => { $('#load').onclick = null; begin(who, vs); }; return; }
  $('#load').hidden = true; $('#pause').hidden = false; $('#pad').style.display = touch ? 'block' : 'none'; mode = 'fight'; newRound(); sized(); Snd.music(true);
}
function newRound() {
  P = fighter(me, false, 440, 1); E = fighter(foe, foe !== 'curac', 840, -1); if (E.boss) E.gauge = 60; if (round > 1) P.gauge = 60;
  shots = []; fx = []; bits = []; words = []; nar = null; curse = null; narIn = 330; timer = 60; phase = 'intro'; ph = 0; camX = 640; for (const k in tap) tap[k] = 0;
}
function endRound(won, how) { phase = 'end'; ph = 0; result = {won, how}; nar = nar && nar.cut ? nar : null; curse = null; wins[won ? 0 : 1]++; shots = shots.filter(s => POW[s.k].big); }
function tick() {
  clock++;
  for (const f of fx) f.n++; fx = fx.filter(f => f.n < 21);
  for (const w of words) w.n++; words = words.filter(w => w.n < (w.big ? 80 : 34));
  for (const b of bits) { b.n++; b.x += b.vx; b.y += b.vy; b.vy += .6; b.a += b.va; if (b.y > FLOOR + 14) { b.y = FLOOR + 14; b.vx *= .5; b.vy = 0; b.va = 0; } } bits = bits.filter(b => b.n < 70);
  if (shake > 0) shake--; if (flash > 0) flash--;
  if (mode !== 'fight') return;
  if (hold > 0) { hold--; return; }
  ph++;
  const still = {x: 0};
  if (phase === 'intro') { step(P, E, still); step(E, P, still); if (ph === 20) Snd.play('big'); if (ph === 80) Snd.play('march'); if (ph > 105) { phase = 'fight'; ph = 0; } }
  else if (phase === 'fight') {
    const a = mine(), b = think(E, P); step(P, E, a); step(E, P, b); stepShots(); narrator();
    if (ph % 60 === 0) timer = Math.max(0, timer - 1);
    if (P.hp <= 0 || E.hp <= 0) endRound(E.hp <= 0 && P.hp > 0, 'ko'); else if (timer <= 0) endRound(P.hp >= E.hp, 'time');
  } else if (phase === 'end') {
    const L = result.won ? E : P, V = result.won ? P : E; stepShots(); step(L, V, still); if (V.st !== 'end') step(V, L, still);
    if (nar && nar.cut && ++nar.n2 > 70) nar = null;
    if (ph > 70 && !air(V) && V.st !== 'end' && !busy(V)) set(V, 'end');
    if (V.st === 'end') { V.vx = 0; V.an = V.n < 10 ? 'win0' : 'win' + (1 + Math.floor(V.n / 10) % 4); }
    if (ph > 60 && !air(L) && L.st !== 'end') { set(L, 'end'); L.vx = 0; L.from = L.an; }
    if (ph === 74) { Snd.play(result.won ? 'burn' : 'ink'); setTimeout(() => Snd.play(result.won ? 'win' : 'lose'), 500); }
    if (L.st === 'end') { const u = ph - 74; if (result.won && !L.boss) { L.an = u < 40 ? 'kneel0' : u < 80 ? 'kneel1' : u < 100 ? 'rise1' : 'idle' + Math.floor(ph / 9) % 8; L.freed = clamp((u - 14) / 50, 0, 1); } else { L.an = result.how === 'ko' ? 'fall2' : 'kneel0'; if (!L.boss) L.ink = clamp(u / 50, 0, 1) * 1.1; L.flat = clamp((u - 60) / 50, 0, 1); } }
    if (ph > 260) { if (Math.max(...wins) >= 2) finish(); else { round++; newRound(); } }
  }
  if (P && phase === 'end' && ph > 60 && Math.abs(P.x - E.x) < 190) { const m = P.x <= E.x ? -2.5 : 2.5; P.x += m; E.x -= m; }
  if (!P) return;
  // keep them on the page and out of each other
  const half = Math.min(610, 360 * VA - 60);
  if (Math.abs(P.x - E.x) < 74 && Math.abs(P.y - E.y) < 200 && phase === 'fight' && E.st !== 'down' && P.st !== 'down') { const m = (74 - Math.abs(P.x - E.x)) / 2, s = P.x <= E.x ? -1 : 1; P.x += s * m; E.x -= s * m; }
  for (const f of [P, E]) { const o = f === P ? E : P; f.x = clamp(f.x, 125, 1155); if (Math.abs(f.x - o.x) > half * 2 - 60) f.x = o.x + Math.sign(f.x - o.x) * (half * 2 - 60); if (f !== P || phase !== 'end') f.ink += ((f === P ? .72 * (1 - f.hp / 100) : 0) - f.ink) * .06; f.show += (f.hp - f.show) * .05; }
}
function finish() {
  const w = wins[0] > wins[1], you = P.who, them = E.who;
  mode = 'menu'; P = E = null; stage = 'nile'; shots = []; fx = []; bits = []; words = []; nar = null; curse = null; mood = 'menu';
  Snd.music(false); $('#pause').hidden = true; $('#pad').style.display = 'none';
  let t = w ? `${NAME[them]} is free.` : `“And ${NAME[you]} was mine,” the Narrator wrote.`;
  if (story) {
    if (w) { story.i++; if (story.i >= story.list.length) { t = 'Every page has its name back. The Narrator is out of ink, and you brought them all home.'; mood = 'home'; Save.set(null); story = null; } else { const n = story.list[story.i]; t += n === 'curac' ? ' Only the Narrator is left.' : ` ${FULL[n]} is next.`; Save.set(story); } }
    else t += ' Cross it out and try again.';
  }
  $('#say').textContent = t; menu();
}
function menu() {      // the title page, or the wall of names between story fights
  $('#menu').hidden = false; const on = story && story.i < story.list.length, list = on ? [story.who, ...story.list] : CAST;
  $('#who').innerHTML = list.map(w => `<button data-w="${w}" aria-label="${FULL[w]}"><img src="card_${w}.jpg?v=${V}" width="150" height="190" alt=""><b>${NAME[w].replace('the', 'The')}</b></button>`).join('');
  $('#who').classList.toggle('wall', !!on);
  [...$('#who').children].forEach((b, i) => {
    if (on) { b.disabled = true; b.classList.toggle('gone', i - 1 > story.i); b.classList.toggle('now', i - 1 === story.i); if (i - 1 === story.i) requestAnimationFrame(() => b.scrollIntoView({block: 'nearest', inline: 'center'})); }
    else { b.classList.toggle('now', b.dataset.w === pick); b.onclick = () => { pick = b.dataset.w; for (const q of $('#who').children) q.classList.toggle('now', q === b); acts(); }; }
  });
  acts(); sized();
}
function acts() {
  const on = story && story.i < story.list.length, old = Save.get(), A = $('#act');
  A.innerHTML = on ? `<button class="torn" id="go">Fight ${NAME[story.list[story.i]]}</button><button class="torn sm" id="quit">Main menu</button>` : `<button class="torn" id="go">Story</button><button class="torn" id="one">One fight</button>${old && old.list ? '<button class="torn sm" id="more">Continue story</button>' : ''}`;
  $('#lvl').hidden = !!on;
  $('#go').onclick = () => { if (!on) { const r = CAST.filter(w => w !== pick).sort(() => Math.random() - .5); story = {who: pick, list: [...r, 'curac'], i: 0, level}; Save.set(story); } begin(story.who, story.list[story.i]); };
  if (on) $('#quit').onclick = () => { story = null; $('#say').textContent = HELLO; menu(); };
  else { $('#one').onclick = () => { const r = CAST.filter(w => w !== pick); begin(pick, r[Math.floor(Math.random() * r.length)]); }; if ($('#more')) $('#more').onclick = () => { story = old; setLevel(old.level); begin(story.who, story.list[story.i]); }; }
}
function setLevel(l) { level = l; for (const q of $('#lvl').children) q.classList.toggle('on', +q.dataset.l === l); }
const HELLO = 'The Narrator’s ink controls everyone in history. Pick someone, free the rest, and cross out what he writes.';

// ---------- drawing ----------
const buf = document.createElement('canvas'); buf.width = 760; buf.height = 620; const bx = buf.getContext('2d');
function part(sheet, k, x, y, u, g = cx) { const q = ATLAS[sheet][k]; if (q) g.drawImage(IMG[sheet + '_' + q[6]], q[0], q[1], q[2], q[3], x - q[4] / u, y - q[5] / u, q[2] / u, q[3] / u); }
function inky(sheet, k, lv) {      // a body with ink climbing it
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, 760, 620); part(sheet, k, 380, 540, 1, bx, 1);
  const q = ATLAS[sheet][k], top = 540 - Math.min(q[5], 330) * lv; bx.globalCompositeOperation = 'source-atop';
  const edge = x => top + 9 * Math.sin(x * .045 + clock * .05) + 4 * Math.sin(x * .09 - clock * .03) - 24 * Math.max(0, Math.sin(x * .062 + 1)) ** 3;
  bx.beginPath(); bx.moveTo(0, 620); for (let x = 0; x <= 760; x += 4) bx.lineTo(x, edge(x)); bx.lineTo(760, 620); bx.closePath(); bx.fillStyle = '#160620'; bx.fill(); bx.lineWidth = 5; bx.strokeStyle = '#8a4ad8'; bx.stroke();
  bx.lineWidth = 3; bx.strokeStyle = '#4a2478'; for (let i = 1; i < 5; i++) { bx.beginPath(); for (let x = 60; x < 700; x += 6) bx.lineTo(x, top + i * 44 + 9 * Math.sin(x * .035 + i * 2 + clock * .04)); bx.stroke(); }
}
function body(f) {
  const s = f === P && f.ink > .02, gone = f.flat || 0;
  cx.save(); cx.beginPath(); cx.rect(-900, -900, 3200, 900 + FLOOR + 26); cx.clip();
  cx.fillStyle = '#05020866'; cx.beginPath(); cx.ellipse(f.x, FLOOR + 6, (96 - f.y * .12) * (1 + gone * .7), 13, 0, 0, 7); cx.fill();
  if (gone > 0) { cx.fillStyle = '#160620'; cx.beginPath(); cx.ellipse(f.x, FLOOR + 4, 110 + 70 * gone, 12 + 8 * gone, 0, 0, 7); cx.fill(); cx.strokeStyle = '#6a34aa'; cx.lineWidth = 3; cx.stroke(); }
  cx.translate(f.x, FLOOR - f.y); cx.scale(f.face * GS * (1 + gone * .5), GS * Math.max(.02, 1 - gone));
  const lift = f.an === 'fall2' ? 26 : 0;
  if (s) { inky(f.sheet, f.an, f.ink); cx.drawImage(buf, -380 / PXU, -540 / PXU - lift, 760 / PXU, 620 / PXU); }
  else if (f.freed > 0) { cx.globalAlpha = 1; part(f.sheet, f.an, 0, -lift, PXU); cx.globalAlpha = f.freed; part(f.sheet, 'n_' + f.an, 0, -lift, PXU); cx.globalAlpha = 1; }
  else part(f.sheet, f.an, 0, -lift, PXU);
  cx.restore();
}
function strip(g, x, y, w, h, col, seed = 1) {      // a torn strip of paper
  g.beginPath(); const n = Math.max(4, Math.round(w / 22)), j = i => 2.4 * Math.sin(i * 12.9 + seed * 7);
  for (let i = 0; i <= n; i++) g.lineTo(x + w * i / n, y + j(i)); for (let i = n; i >= 0; i--) g.lineTo(x + w * i / n, y + h + j(i + 40)); g.closePath(); g.fillStyle = col; g.fill();
}
function write(t, x, y, z, font, col, al = 'left') { cx.font = `${z}px ${font}`; cx.textAlign = al; cx.fillStyle = col; cx.fillText(t, x, y); }
function hud(vw) {      // drawn in its own flat space, vw wide
  const bw = vw / 2 - 62, y = 16;
  for (const [f, i] of [[P, 0], [E, 1]]) {
    const L = i ? vw - 16 - bw : 16, fill = (v, c, s) => { const w = bw * clamp(v / 100, 0, 1); if (w > 3) strip(cx, i ? L : L + bw - w, y + 3, w, 24, c, s); };
    cx.save(); cx.shadowColor = '#000a'; cx.shadowBlur = 8; cx.shadowOffsetY = 3; strip(cx, L - 4, y - 2, bw + 8, 34, '#3a2a22', 2 + i); cx.restore();
    strip(cx, L, y + 3, bw, 24, '#160620', 3); fill(f.show, '#6a34aa', 4); fill(f.hp, i ? '#b8351f' : '#e0a23c', 5 + i);
    write(vw < 800 ? NAME[f.who].replace('the', 'The') : FULL[f.who], i ? L + bw - 8 : L + 8, y + 54, 22, 'Title', '#f5e9cf', i ? 'right' : 'left');
    for (let q = 0; q < 2; q++) { cx.beginPath(); cx.arc(i ? L + 12 + q * 24 : L + bw - 12 - q * 24, y + 46, 8, 0, 7); cx.fillStyle = q < wins[i] ? (i ? '#8a4ad8' : '#ffc45a') : '#0009'; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = '#c4a878'; cx.stroke(); }
  }
  write(String(timer), vw / 2, y + 30, 38, 'Title', timer < 11 ? '#ff9a4a' : '#f5e9cf', 'center');
  const gx = 20, gy = 84, gw = Math.min(260, vw * .3), full = P.gauge >= 100; strip(cx, gx - 3, gy - 3, gw + 6, 20, '#3a2a22', 9); strip(cx, gx, gy, gw, 14, '#160620', 8); if (P.gauge > 2) strip(cx, gx, gy, gw * P.gauge / 100, 14, full ? (clock % 20 < 10 ? '#fff0c0' : '#ffb040') : '#e9892c', 7);
  write(full ? 'Full light. Press Power' : P.gauge >= 25 ? 'Light' : 'Light is low', gx + 2, gy + 36, 18, 'Cap', '#f5e9cf');
  if (P.combo > 1 && P.comboT > 0) { write(P.combo + ' hits', 24, portrait ? 232 : 166, 34, 'Title', '#ffc45a'); }
}
function drawNar(vw) {
  if (!nar) { if (curse) { const a = Math.min(1, curse.t / 40); cx.globalAlpha = a; cx.font = '24px Cap'; const w = cx.measureText(curse.d).width + 44; const cy = portrait ? 144 : 90; strip(cx, vw / 2 - w / 2, cy, w, 40, '#2c1044', 4); write(curse.d, vw / 2, cy + 28, 24, 'Cap', '#e2c8ff', 'center'); cx.globalAlpha = 1; } return; }
  const t = nar.txt; let z = 34; cx.font = z + 'px Ink'; let w = cx.measureText(t).width; if (w > vw - 90) { z *= (vw - 90) / w; w = vw - 90; }
  const inn = ease(clamp(nar.n / 18, 0, 1)), out = nar.cut ? clamp(1.5 - nar.n2 / 46, 0, 1) : clamp((nar.dur + 60 - nar.n) / 16, 0, 1), x = vw / 2 - w / 2, y = (portrait ? 142 : 92) - 90 * (1 - inn);
  cx.save(); cx.globalAlpha = Math.min(1, out); cx.save(); cx.shadowColor = '#000b'; cx.shadowBlur = 12; cx.shadowOffsetY = 5; strip(cx, x - 30, y, w + 60, 54, '#c4a878', 6); cx.restore();
  const n = Math.min(t.length, Math.floor(nar.n / nar.dur * t.length)); cx.font = z + 'px Ink'; cx.textAlign = 'left'; cx.fillStyle = '#1a0620'; const s = t.slice(0, n); cx.fillText(s, x, y + 38);
  const e = x + cx.measureText(s).width;
  if (!nar.cut && nar.n < nar.dur) { cx.save(); cx.translate(e + 4, y + 38 + 3 * Math.sin(nar.n * .9)); cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(10, -40, 52, -84); cx.quadraticCurveTo(48, -40, 12, -12); cx.closePath(); cx.fillStyle = '#241030'; cx.fill(); cx.strokeStyle = '#8a4ad8'; cx.lineWidth = 2; cx.stroke(); cx.restore(); }
  if (nar.cut) { const u = clamp(nar.n2 / 12, 0, 1); cx.lineCap = 'round'; for (const [lw, c] of [[24, '#ff7a1a44'], [12, '#ff9a3a99'], [5, '#fff0c0']]) { cx.lineWidth = lw; cx.strokeStyle = c; cx.beginPath(); for (let i = 0; i <= 20; i++) cx.lineTo(x - 16 + (w + 32) * u * i / 20, y + 28 + 3 * Math.sin(i)); cx.stroke(); } }
  else { const m = nar.n < nar.dur ? 'Land hits to cross it out' : 'He finished it'; cx.font = '20px Cap'; const mw = cx.measureText(m).width, tw = mw + (nar.n < nar.dur ? 112 : 0), X = vw / 2 - tw / 2; strip(cx, X - 14, y + 62, tw + 28, 34, '#1c0c12dd', 3); write(m, X, y + 86, 20, 'Cap', '#ffd9a0'); if (nar.n < nar.dur) for (let i = 0; i < nar.need; i++) { cx.beginPath(); cx.arc(X + mw + 26 + i * 32, y + 79, 10, 0, 7); cx.fillStyle = i < nar.got ? '#ffc45a' : '#000'; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = '#c4a878'; cx.stroke(); } }
  cx.restore();
}
function draw() {
  const dpr = cv.width / W;
  let vw = 1280, vh = vw / VA, vx = 0, vy = 0;
  const wide = Math.min(1280, 720 * VA), inFight = mode === 'fight' && P;
  if (inFight) { const d = Math.abs(P.x - E.x), z = clamp((d + 520) / wide, .72, 1) * (phase === 'end' && ph > 70 ? .9 : 1); camZ += (z - camZ) * .05; camX += ((P.x + E.x) / 2 - camX) * .12; } else { camZ += (1 - camZ) * .08; camX += (640 - camX) * .1; }
  vw = wide * camZ; vh = vw / VA; vx = clamp(camX - vw / 2, 0, 1280 - vw); const up = P ? Math.max(P.y, E.y) : 0; vy = Math.max(0, Math.min(720 - vh, 720 - vh - Math.max(0, up + 380 - (FLOOR - (720 - vh)))));
  const s = W / vw * dpr, sx = calm ? 0 : shake * .7 * Math.sin(clock * 2.3), sy = calm ? 0 : shake * .5 * Math.cos(clock * 2.9);
  cx.setTransform(s, 0, 0, s, (-vx + sx) * s, (-vy + sy) * s); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
  if (IMG[stage + '5']) cx.drawImage(IMG[stage + Math.floor(clock / 8) % 6], -8, -8, 1296, 736);
  if (P) {
    for (const q of shots) if (POW[q.k].back) drawShot(q);
    const first = P.st === 'move' ? E : P; if (mode !== 'load') { body(first); body(first === P ? E : P); }
    for (const q of shots) if (!POW[q.k].back) drawShot(q);
  }
  for (const f of fx) { const i = Math.min(2, Math.floor(f.n / 6)); if (f.n > 17) continue; cx.save(); cx.translate(f.by ? f.by.x + f.d * 70 : f.x, f.y); cx.scale((f.d || 1) * (f.s || 1), f.s || 1); part('fx', f.k + i, 0, 0, FXU); cx.restore(); }
  for (const b of bits) { cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.globalAlpha = clamp((70 - b.n) / 20, 0, 1); cx.fillStyle = b.c; cx.beginPath(); if (b.ink) cx.ellipse(0, 0, b.s * .8, b.s * .55, 0, 0, 7); else { cx.moveTo(-b.s, -b.s * .5); cx.lineTo(b.s * .4, -b.s); cx.lineTo(b.s, b.s * .3); cx.lineTo(-b.s * .3, b.s * .8); } cx.fill(); cx.restore(); }
  if (curse && curse.id === 'flood') { const a = Math.min(1, curse.t / 50, (400 - curse.t) / 50), y = FLOOR + 30 - 78 * a; cx.beginPath(); cx.moveTo(-20, 760); for (let x = -20; x <= 1300; x += 16) cx.lineTo(x, y + 8 * Math.sin(x * .02 + clock * .06) + 5 * Math.sin(x * .05 - clock * .04)); cx.lineTo(1300, 760); cx.closePath(); cx.fillStyle = '#160620e8'; cx.fill(); cx.lineWidth = 4; cx.strokeStyle = '#8a4ad8'; cx.stroke(); }
  if (curse && curse.id === 'dark') { const a = Math.min(1, curse.t / 50, (400 - curse.t) / 50) * .95, r = 215 + 12 * Math.sin(clock * .1), g = cx.createRadialGradient(P.x, FLOOR - P.y - 180, 60, P.x, FLOOR - P.y - 180, r); g.addColorStop(0, 'rgba(8,3,12,0)'); g.addColorStop(1, `rgba(8,3,12,${a})`); cx.fillStyle = g; cx.fillRect(-20, -20, 1320, 760); cx.fillStyle = `rgba(190,120,255,${a})`; if (E.hp > 0) for (const q of [0, 14]) { cx.beginPath(); cx.ellipse(E.x + E.face * (18 + q), FLOOR - E.y - (E.an.startsWith('crouch') ? 230 : 285), 5, 3, 0, 0, 7); cx.fill(); } }
  for (const w of words) { if (w.big) continue; const z = w.n < 5 ? .5 + w.n * .14 : 1.05, a = clamp((34 - w.n) / 10, 0, 1); cx.save(); cx.globalAlpha = a; cx.translate(clamp(w.x, vx + 110, vx + vw - 110), Math.max(vy + 190, w.y - w.n)); cx.rotate(w.r); cx.scale(z, z); part('fx', 'w_' + w.k, 0, 0, FXU); cx.restore(); }
  if (flash > 0 && !calm) { cx.fillStyle = `rgba(255,226,170,${flash * .025})`; cx.fillRect(-20, -20, 1320, 760); }
  // flat things over the top
  const fw = portrait ? 760 : 1000, k = W / fw * dpr, fh = fw / VA; cx.setTransform(k, 0, 0, k, 0, 0);
  const big = (n, x, y, z = 1, a = 1) => { const q = ATLAS.fx[n], m = Math.min(z, (fw - 30) / (q[2] / FXU)); cx.save(); cx.globalAlpha = a; cx.translate(x, y); cx.scale(m, m); part('fx', n, 0, 0, FXU); cx.restore(); };
  if (inFight) {
    hud(fw); drawNar(fw);
    for (const w of words) if (w.big) big('w_crossed', fw / 2, fh * .47, w.n < 6 ? .5 + w.n * .1 : 1.05, clamp((80 - w.n) / 16, 0, 1));
    const pop = u => u < 7 ? 2 - u / 7 : 1;
    if (phase === 'intro') { if (ph < 72) big(E.boss && round === 1 ? 'w_final' : 'w_round' + Math.min(3, round), fw / 2, fh * .36, pop(ph)); else big('w_fight', fw / 2, fh * .36, pop(ph - 72)); }
    if (phase === 'end') { if (result.how === 'time' && ph < 70) big('w_time', fw / 2, fh * .36, pop(ph)); if (ph > 74) { big(result.won ? (E.boss ? 'w_crossed' : 'w_free') : 'w_inked', fw / 2, fh * .40, pop(ph - 74)); const t = result.won ? (E.boss ? 'His own ink takes him.' : P.hp > 99 ? 'Not one drop of ink on you.' : `The ink lets go of ${NAME[E.who]}.`) : `The ink takes ${NAME[P.who]}.`; if (ph > 100) { cx.font = '26px Cap'; const w = cx.measureText(t).width + 50; strip(cx, fw / 2 - w / 2, fh * .52, w, 44, '#1c0c12e6', 5); write(t, fw / 2, fh * .52 + 31, 26, 'Cap', '#ffe2b0', 'center'); } } }
    if (mode === 'fight' && paused) { cx.fillStyle = '#0a0410b0'; cx.fillRect(0, 0, fw, fh); write('Paused', fw / 2, fh / 2, 54, 'Title', '#f5e9cf', 'center'); }
  } else if (mode === 'menu') { if (mood === 'home') big('w_home', fw / 2, fh * (short ? .16 : .3), short ? .7 : 1); else if (short) big('w_t2', fw / 2, fh * .19, .66); else { const q = portrait ? 1 : .8; big('w_t1', fw / 2, fh * (portrait ? .20 : .07), .74 * q); big('w_t2', fw / 2, fh * (portrait ? .48 : .235), .92 * q); } }
}

// ---------- buttons, stick, keys, gamepad ----------
let touch = matchMedia('(pointer: coarse)').matches, paused = false; const stick = {x: 0, y: 0, id: null};
function sized() {
  const r = $('#app').getBoundingClientRect(), aw = r.width, ah = r.height; portrait = ah > aw * 1.05; short = !portrait && ah < 480;
  VA = portrait ? .98 : clamp(aw / ah, 1.2, 16 / 9); W = Math.round(Math.min(aw, ah * VA)); if (portrait) { if (mode !== 'fight') VA = 1.75; W = Math.round(Math.min(aw, ah * .58 * VA)); } H = Math.round(W / VA);
  const top = portrait ? 48 : (ah - H) / 2, left = (aw - W) / 2, d = Math.min(2, devicePixelRatio || 1, 1800 / W); cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.cssText = `left:${left}px;top:${top}px;width:${W}px;height:${H}px`;
  const tp = $('#top').style; if (portrait) tp.cssText = 'right:6px;top:2px'; else tp.cssText = `left:50%;transform:translateX(-50%);bottom:${mode === 'menu' ? 'auto;top:4px;left:auto;right:6px;transform:none' : '4px'};${mode === 'menu' ? '' : 'top:auto;right:auto'}`;
  const pad = $('#pad'), py = portrait ? top + H + 6 : 0, ph_ = portrait ? ah - py : ah, u = portrait ? Math.min(aw / 7.2, ph_ / 5.1) : clamp(ah / 6.2, 50, 82); pad.style.cssText += `;left:0;top:${py}px;width:${aw}px;height:${ph_}px;pointer-events:none`;
  const st = $('#stick'), z = u * 2.7, cy = portrait ? ph_ / 2 : ph_ - z / 2 - 12; st.style.cssText = `left:${10}px;top:${cy - z / 2}px;width:${z}px;height:${z}px;pointer-events:auto`;
  const A = {punch: [-3.42, -.55, 1.32], kick: [-2.0, -.10, 1.32], slash: [-.72, -.72, 1.32], power: [-2.12, -1.52, 1.32], block: [-3.0, .92, 1.5]}, oy = portrait ? ph_ / 2 + u * .2 : ph_ - u * 1.85;
  for (const b of document.querySelectorAll('.b')) { const q = A[b.dataset.k], w = q[2] * u; b.style.cssText = `width:${w}px;height:${w * .84}px;left:${aw + q[0] * u - w / 2 - 8}px;top:${oy + q[1] * u - w * .42}px;pointer-events:auto;font-size:${Math.max(13, u * .25)}px;opacity:${portrait ? 1 : .84}`; }
  $('#keys').textContent = touch ? 'Stick up jumps. Flick it twice to dash. Down with Kick trips. Hold Block to guard.' : 'Move with the arrows or WASD, and tap twice to dash. J punch, K kick, L slash, U power, Shift or I block. A gamepad works too.';
}
const nub = $('#nub');
function stickAt(e) { const r = $('#stick').getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = Math.abs(x) > .28 ? x : 0; stick.y = y; nub.style.transform = `translate(${x * 60}%,${y * 60}%)`; }
$('#stick').addEventListener('pointerdown', e => { e.preventDefault(); stick.id = e.pointerId; try { $('#stick').setPointerCapture(e.pointerId); } catch (x) { /* fine */ } stickAt(e); });
$('#stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickAt(e); });
for (const n of ['pointerup', 'pointercancel']) $('#stick').addEventListener(n, () => { stick.x = stick.y = 0; stick.id = null; nub.style.transform = ''; });
for (const b of document.querySelectorAll('.b')) {
  const k = b.dataset.k, off = () => { b.classList.remove('on'); if (k === 'block') key.block = false; };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (k === 'block') key.block = true; else tap[k] = 9; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
}
const KEYS = {ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down', KeyJ: 'punch', KeyK: 'kick', KeyL: 'slash', KeyU: 'power', KeyI: 'block', ShiftLeft: 'block', ShiftRight: 'block'};
addEventListener('keydown', e => { if (mode !== 'fight') return; if (e.code === 'Escape' || e.code === 'KeyP') { pause(!paused); return; } const k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return; if (['punch', 'kick', 'slash', 'power'].includes(k)) tap[k] = 9; else key[k] = true; });
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) key[k] = false; });
let gp = {};
function pads() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return; const b = i => g.buttons[i] && g.buttons[i].pressed, ax = g.axes[0] || 0, ay = g.axes[1] || 0, now = {punch: b(0), kick: b(1), slash: b(2), power: b(3)}; for (const k in now) { if (now[k] && !gp[k]) tap[k] = 9; } gp = now; key.block = b(5) || b(4); key.left = ax < -.4 || b(14); key.right = ax > .4 || b(15); key.up = ay < -.6 || b(12); key.down = ay > .5 || b(13); }
function pause(v) { paused = v; $('#pause').textContent = v ? 'Resume' : 'Pause'; Snd.music(!v && mode === 'fight'); }
$('#pause').onclick = () => pause(!paused);
$('#snd').onclick = () => { Snd.start(); $('#snd').textContent = Snd.toggle() ? 'Sound on' : 'Sound off'; };
for (const b of $('#lvl').children) b.onclick = () => setLevel(+b.dataset.l);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch) { touch = true; if (mode === 'fight') $('#pad').style.display = 'block'; sized(); } }, true);
addEventListener('resize', sized); addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'fight') pause(true); });
addEventListener('blur', () => { for (const k in key) key[k] = false; });

// ---------- load, then run ----------
let last = 0, acc = 0, slowN = 0;
function loop(t) {
  requestAnimationFrame(loop); const d = Math.min(100, t - last); last = t; acc += d; let n = 0; pads();
  while (acc >= 1000 / 60 && n < 5) { acc -= 1000 / 60; n++; if (!paused) tick(); } if (n === 5) acc = 0;
  if (!n) return; Snd.tick(P && phase === 'fight' && (P.hp < 40 || E.hp < 40));
  const b = document.querySelector('.b[data-k=power]'); if (P) b.classList.toggle('full', P.gauge >= 100 && mode === 'fight'); draw();
}
const sheets = n => { const m = Math.max(...Object.values(ATLAS[n]).map(q => q[6])), a = []; for (let i = 0; i <= m; i++) a.push([n + '_' + i, `${n}_${i}.webp`]); return a; };
const scene = n => [0, 1, 2, 3, 4, 5].map(i => [n + i, `${n}${i}.jpg`]);
async function need(files) {
  const f = files.filter(q => !IMG[q[0]]); let got = 0; $('#bar i').style.width = '0';
  await Promise.all(f.map(([k, u]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; $('#bar i').style.width = ++got / f.length * 100 + '%'; ok(); }; i.onerror = () => no(new Error(u)); i.src = u + '?v=' + V; })));
}
Promise.all([need([...sheets('fx'), ...scene('nile')]), ...['Ink', 'Title', 'Cap'].map(f => document.fonts.load('20px ' + f).catch(() => 0))]).then(() => {
  mode = 'menu'; $('#load').hidden = true; $('#say').textContent = HELLO; if (!location.hostname.endsWith('github.io')) $('#home').hidden = true; menu(); requestAnimationFrame(t => { last = t; loop(t); });
}).catch(e => { $('#lt').textContent = 'A drawing did not load (' + e.message + '). Reload the page to try again.'; });
window.paperFight = {get s() { return {mode, phase, ph, round, wins, timer, P, E, nar, curse, shots, level, story, stage}; }, tick, draw, key, tap, think, begin, set: (f, v) => Object.assign(f, v), narrate: id => { bag = [LINES.find(l => l.id === id)]; narIn = 1; nar = null; }};
}
