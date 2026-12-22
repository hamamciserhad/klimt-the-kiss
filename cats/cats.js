{
// Her piksel bir renk rampası + parlaklık tutar; ışık parlaklığı değiştirir, Bayer deseni rampaya yuvarlar.
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const RAMPS = Object.entries({
  bg: ['#1b1420', '#2b1f25', '#43301f', '#604824', '#86672b', '#b8923a', '#e8c65c'],
  gold: ['#5e3315', '#96591c', '#c98a2b', '#e6ad3c', '#f7cf5f', '#fff0a6'],
  peach: ['#6b3019', '#a35126', '#cf7736', '#e99a4d', '#f8bf74', '#ffe3a6'],
  ink: ['#0e0a12', '#19121f', '#271d33', '#3a2d4d', '#54446e', '#7c6a9c'],
  fur: ['#7d3f2c', '#ad6540', '#d58f5c', '#f0b987', '#fbdcb6', '#fff6e6'],
  white: ['#8f7a80', '#bfaaa6', '#e2d3c6', '#f6ecdc', '#ffffff'],
  slate: ['#2f3340', '#4c5563', '#707d88', '#9dabb0', '#cfd8d4'],
  pink: ['#8c2f4a', '#c94f6d', '#f07f92', '#ffb3b8', '#ffe0dc'],
  red: ['#4f0f1f', '#851a2a', '#bf3035', '#e8604a', '#ffa07a'],
  violet: ['#2d1b4e', '#50307d', '#7a4fb0', '#a67fd6', '#d9bdf5'],
  blue: ['#141c4a', '#24358a', '#3c5cc6', '#6c93ea', '#b4d2ff'],
  green: ['#142819', '#214427', '#386a35', '#5f9548', '#9cc465'],
  lime: ['#20331a', '#476f2a', '#8bb43c', '#d3e35c', '#fbffb0']
});
const ID = {}, PAL = [null];
RAMPS.forEach(([n, c], i) => { ID[n] = i + 1; PAL.push(c.map(hex)); });
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;

let W, H, OX, OY, scale, ramp, val, gold, out, baseR, baseV, baseG, underR, underV, underG, when, born = 0;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const BUILT = { leaf: 1, grass: 1, pour: 1, tiles: 1, bloom: 1, black: 1, ginger: 1, tails: 1, sheen: -1 };
const S = { ...BUILT, lean: 0, eyes: 1, tail: 0, purr: 0, wave: 999, wx: 80, wy: 50 };
const light = { x: 40, y: 40 }, aim = { x: 40, y: 40 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- çizim yardımcıları (figür koordinatlarında) ----
function px(x, y, r, v, m = 0) {
  x = Math.round(x) + OX; y = Math.round(y) + OY;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x; ramp[i] = ID[r]; val[i] = v; gold[i] = m; if (when) when[i] = born;
}
function smooth(p, closed = true, n = 8) {
  const o = [], L = p.length, at = i => closed ? p[(i + L) % L] : p[clamp(i, 0, L - 1)];
  for (let i = 0; i < (closed ? L : L - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  if (!closed) o.push(p[L - 1]);
  return o;
}
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// Dolu şekil: fn(x, y, kenarMı) -> [rampa, parlaklık, metal]
function shape(p, fn) {
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++)
    if (inside(p, x + .01, y + .01)) {
      const e = !inside(p, x - .99, y) || !inside(p, x + 1.01, y) || !inside(p, x, y - .99) || !inside(p, x, y + 1.01);
      const c = fn(x, y, e); if (c) px(x, y, ...c);
    }
}
function line(p, r, v) {
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let k = 0; k <= n; k++) px(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), r, v);
  }
}
const sprite = (rows, x, y, key) => rows.forEach((row, j) => [...row].forEach((c, i) => key[c] && px(x + i, y + j, ...key[c])));

// ---- sabit sahne ----
const CLOAK = smooth([[64,6],[42,10],[25,22],[16,42],[13,80],[12,120],[15,152],[23,178],[36,192],[64,196],[92,194],[116,190],[127,180],[125,150],[119,120],[114,94],[117,74],[116,50],[106,28],[86,11]]);
const seam = y => 68 + Math.sin(y * .03) * 5;
const ground = x => 168 + Math.sin(x * .035) * 6 + Math.sin(x * .011 + 2) * 7;
const RINGS = [[96,112,7],[111,128,8],[93,142,11],[113,154,9],[100,170,8],[118,174,5],[82,160,5],[104,100,4]];
const SPIRALS = [[34,82,7],[52,124,8],[28,142,7],[50,168,7],[24,50,5],[100,30,6],[36,24,5]];
const DOTS = [[84,122,7],[82,180,7],[106,184,5]];
let flowers = [], squares = [], when0;

function buildScene() {
  ramp = new Uint8Array(W * H); val = new Float32Array(W * H); gold = new Float32Array(W * H);
  // zemin: varak serpilmiş gece altını
  for (let y = -OY; y < H - OY; y++) for (let x = -OX; x < W - OX; x++) {
    const n = Math.sin(x * .05 + Math.sin(y * .03) * 2) * Math.cos(y * .04 + x * .02), sp = hash(x, y);
    const a = hash(Math.floor(x / 11), Math.floor(y / 11)), b = hash(Math.floor(x / 22) + 50, Math.floor(y / 11)), c = hash(Math.floor(x / 11) + 90, Math.floor(y / 22));
    const leaf = (a > .62 ? .13 : 0) + (b > .8 ? .1 : 0) + (c > .84 ? .1 : 0) - (a < .16 ? .07 : 0);
    px(x, y, 'bg', .27 + n * .06 + leaf + ((y & 1) ? .02 : 0) + (sp > .992 ? .4 : sp > .96 ? .1 : 0), .55);
  }
  // çayır
  for (let x = -OX; x < W - OX; x++) for (let y = Math.floor(ground(x)); y < H - OY; y++) {
    const d = y - ground(x), blade = hash(x, Math.floor((y + hash(x, 3) * 9) / 5));
    px(x, y, 'green', d < 1 ? .85 : .28 + blade * .45, .12);
  }
  // pelerin: solda tuğla şeritler, sağda çiçekli kumaş
  underR = ramp.slice(); underV = val.slice(); underG = gold.slice(); when = new Float32Array(W * H).fill(-1);
  const cols = []; for (let x = 8, i = 0; x < 80; i++) { const w = 3 + Math.floor(hash(i, 5) * 4); for (let k = 0; k < w; k++) cols[x + k] = [i, k, w]; x += w; }
  shape(CLOAK, (x, y, e) => {
    born = 0; if (e) return ['ink', .12];
    if (y < 34 + Math.abs(x - 62) * .25 || (x > 100 && y < 92)) return ['gold', .52 + hash(x, y) * .12 - (y - 6) * .002, 1];
    if (x < seam(y)) {
      const [c, k, w] = cols[x] || [0, 0, 4], len = 9 + Math.floor(hash(c, 9) * 9), row = Math.floor((y + hash(c, 1) * 20) / len), q = hash(c, row), top = Math.floor((y + hash(c, 1) * 20) % len);
      born = .05 + clamp(y / 200) * .6 + hash(c, row + 40) * .3; // taşlar yukarıdan aşağı dizilir
      if (q < .2 && top) return ['ink', .2 + hash(x, y) * .08];
      if (q < .28 && top) return ['slate', .5 + hash(c, y) * .15, .4];
      if (q < .33 && top) return ['white', .6, .3];
      return [q > .62 ? 'peach' : 'gold', (k === w - 1 || !top ? .2 : .42) + q * .28 + hash(x, y) * .06, 1];
    }
    born = .12 + clamp((y - 30) / 170) * .4 + hash(x >> 1, y >> 1) * .12;
    if (x - seam(y) < 1) return ['ink', .3];
    return ['peach', .46 + Math.sin(x * .3 + Math.sin(y * .1) * 2) * .07 + hash(x, y) * .13, .9];
  });
  // büyük siyah bloklar
  born = 0;
  [[40,64,11,20],[20,98,8,15],[56,98,7,14],[36,146,9,17],[60,142,6,13],[25,164,6,11]].forEach(([x, y, w, h]) => { born = .15 + y / 240; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, 'ink', j && i ? .14 + hash(x + i, y + j) * .08 : .5); });
  // çiçek topları ve serpme çiçekler
  DOTS.forEach(([cx, cy, r], n) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) born = .5 + n * .1 + Math.hypot(x, y) / r * .25, px(cx + x, cy + y, ['blue', 'violet', 'red', 'blue'][Math.floor(hash(Math.floor((cx + x) / 2), Math.floor((cy + y) / 2)) * 4)], .35 + ((x & 1) ? .3 : .12), .2); });
  [[78,106,'violet'],[88,102,'white'],[80,138,'red'],[104,118,'violet'],[88,186,'white'],[96,124,'white'],[80,150,'violet'],[104,142,'red'],[92,158,'violet'],[76,168,'white'],[119,140,'violet'],[110,166,'red']].forEach(([x, y, c], n) => {
    born = .4 + n * .045; sprite(['.a.', 'aba', '.a.'], x - 1, y - 1, { a: [c, .65, .2], b: ['gold', .85, 1] }); });
  when0 = when; when = null; born = 0;
  baseR = ramp; baseV = val; baseG = gold;
  ramp = new Uint8Array(W * H); val = new Float32Array(W * H); gold = new Float32Array(W * H);

  flowers = [];
  for (let i = 0; i < W * 1.5; i++) {
    const x = Math.floor(hash(i, 21) * W) - OX, top = ground(x) + 2, y = top + Math.pow(hash(i, 22), .8) * (H - OY - top);
    if (y < 200 && x > 14 && x < 126) continue;
    flowers.push({ x, y: Math.round(y), k: hash(i, 23), c: ['violet', 'red', 'gold', 'white', 'blue', 'gold', 'pink'][Math.floor(hash(i, 24) * 7)], t: hash(i, 25) * 7 });
  }
  flowers.sort((a, b) => a.y - b.y);
  squares = [];
  for (let i = 0; i < W * .32; i++) squares.push({ x: hash(i, 31) * W - OX, y: hash(i, 32) * 400, v: 2 + hash(i, 33) * 5, s: 1 + Math.floor(hash(i, 34) * 3.4), t: hash(i, 35) * 9 });
}

// ---- hareketli parçalar ----
const grow = (r, i, n) => Math.round(r * (1 - Math.pow(1 - clamp(S.bloom * 1.6 - i / n * .6), 3)));
function spiral(cx, cy, r, t, dir) {
  if (r < 1) return;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y); if (d > r + .3) continue;
    const f = d / 3 - Math.atan2(y, x) / 6.283 * dir - t * .25; const on = f - Math.floor(f) < .42;
    px(cx + x, cy + y, on ? 'gold' : 'peach', on ? .12 : .74, 1);
  }
}
function ring(cx, cy, r, t) {
  if (r < 1) return;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y); if (d > r + .3) continue;
    const k = Math.round(r - d), a = Math.atan2(y, x) + t * .35 * (r % 2 ? 1 : -1);
    if (k === 0) px(cx + x, cy + y, 'ink', .35);
    else if (k === 2 && r > 4) px(cx + x, cy + y, Math.sin(a * Math.round(r * 1.3)) > 0 ? 'white' : 'gold', .7, 1);
    else if (d < 1.6) px(cx + x, cy + y, 'ink', .3); else if (d < 2.7) px(cx + x, cy + y, 'white', .8, .4);
    else px(cx + x, cy + y, 'gold', k % 2 ? .62 : .3, 1);
  }
}
const FLOWER_BIG = ['.aa.aa.', 'aaaaaaa', '.aabaa.', 'aabcbaa', '.aabaa.', 'aaaaaaa', '.aa.aa.'], FLOWER = ['.a.a.', 'aabaa', '.bcb.', 'aabaa', '.a.a.'], BUD = ['.a.', 'aba', '.a.'];
const HEART = ['.aa.bb.', 'acabbbb', 'aabbbbb', '.bbbbb.', '..bbb..', '...b...'], HEART_S = ['a.b', 'abb', '.b.'];
function tail(pts, r, dark, t) {
  if (S.tails > 0) smooth(pts, false, 14).forEach(([x, y], i, a) => {
    if (i > a.length * S.tails) return;
    const w = 2.6 - (i / a.length) * .7, tip = i > a.length * .8;
    for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) if (u * u + v * v < w * w) px(x + u, y + v, tip && !dark ? 'white' : r, (dark ? .3 : .55) - (u + v) * .07 + (!dark && i % 9 < 3 ? -.22 : 0));
  });
}

function eye(x, y, c) {
  sprite(['.aaaa.', 'aaaaaa', 'aaaaaa', 'aaaaaa', '.aaaa.'], x, y - 1, { a: [c, .74] });
  const u = Math.round(clamp((light.x - x - 3) / 22, -1, 1) * 1.4 + 2), v = Math.round(clamp((light.y - y - 2) / 22, -1, 1));
  sprite(['cb', 'bb', 'bb'], x + u, y + v, { b: ['ink', .02], c: ['white', 1] });
}
// Siyah kedi: düz ton blokları, mor kenar ışığı, az doku
const coat = (cx, cy, rx, ry, b = 0) => (x, y, e) => {
  const u = (x - cx) / rx, v = (y - cy) / ry, l = -u * .45 - v * .8;
  if (e) return l > .15 ? ['violet', .5, .1] : ['ink', .04];
  return ['ink', .33 + b + clamp(l, -1, 1) * .2, .1];
};
const tuft = (p, v = .72) => p.forEach(([x, y, a, b]) => line([[x, y], [x + a, y + b]], 'ink', v));
function blackBody() {
  shape(smooth([[33,56],[37,46],[48,40],[66,42],[80,54],[86,72],[84,90],[72,99],[58,93],[44,80],[35,68]]), coat(60, 68, 27, 30));
  tuft([[42,60,2,4],[47,68,2,4],[53,76,3,4],[50,59,2,4],[60,84,3,3]], .6);
}
function blackArm() {
  shape(smooth([[66,84],[78,83],[96,87],[108,83],[116,84],[120,89],[117,95],[108,98],[94,100],[78,99],[66,94]]), coat(92, 91, 30, 9, .04));
  [[111,96],[115,94]].forEach(([x, y]) => line([[x, y - 3], [x, y]], 'ink', .02));
  tuft([[80,88,4,1],[90,90,4,1],[74,92,4,1]], .6);
  // boynun önündeki krem pati
  shape(smooth([[71,68],[76,66],[81,69],[82,76],[79,82],[74,83],[70,79],[69,73]]), (x, y, e) => ['white', (e ? .42 : .78) - (y - 66) * .008, .1]);
  [[74,67],[78,67]].forEach(([x, y]) => line([[x, y], [x, y + 3]], 'fur', .25));
}
function blackCat(dx, dy, eyes, twitch, t) {
  const k = .17 * S.lean, sk = x => (x - 62) * k, at = p => p.map(([x, y]) => [x + dx + (35 - y) * k * .7, y + dy + sk(x)]); // öperken baş yana eğilir
  // kulaklar
  shape(smooth(at([[39,32],[39 - twitch,20],[41 - twitch,5 + twitch],[50,11],[59,19],[54,30]])), coat(49 + dx, 18 + dy, 11, 15, .04));
  shape(at([[43,25],[43.5 - twitch,11 + twitch],[53,20]]), (x, y) => ['pink', .34 + (y - dy) * .006]);
  shape(smooth(at([[65,19],[73,10],[81,4],[83,18],[83,31],[72,30]])), coat(75 + dx, 18 + dy, 10, 15, .04));
  shape(at([[71,19],[79,10.5],[80,25]]), (x, y) => ['pink', .36 + (y - dy) * .006]);
  // kafa: geniş yanaklar, küçük çene
  shape(smooth(at([[38,36],[42,24],[51,17],[62,15],[73,17],[81,24],[85,34],[85,43],[81,50],[73,55],[62,56],[51,54],[43,48],[37,45]])), coat(61 + dx, 35 + dy, 24, 21, .02));
  const o = tuft; const at4 = p => p.map(([x, y, a, b]) => [...at([[x, y]])[0], a, b]);
  o(at4([[58,17,1,4],[62,16,0,5],[66,17,-1,4],[41,41,3,1],[42,45,3,0],[46,49,3,-1]]), .74);
  // ağız çevresi biraz daha açık
  shape(smooth(at([[64,43],[69,40],[75,40],[81,42],[83,47],[79,52],[72,53],[66,50]])), (x, y) => ['ink', .62 - (y - dy - 42) * .02, .1]);
  sprite(['aaaaa', '.bbb.', '..b..'], 72 + dx, 40 + dy + sk(74), { a: ['pink', .62], b: ['pink', .4] });
  line(at([[74,43],[74,46],[71,48],[68,47]]), 'ink', .02); line(at([[74,46],[77,48],[80,47]]), 'ink', .02);
  const e = (x, w) => {
    const y = 30 + dy + Math.round(sk(x + 3)); x += dx;
    if (eyes > .6) {
      const wide = w === 8, rows = wide ? ['.kkkkkk.', 'kaaaaaak', 'kaaaaaak', 'kaaaaaak', 'kbaaaabk', '.kbbbbk.'] : ['.kkkkk.', 'kaaaaak', 'kaaaaak', 'kaaaaak', 'kbaaabk', '.kbbbk.'];
      sprite(rows, x, y, { a: ['lime', .74], b: ['lime', .5], k: ['ink', .02] });
      const u = Math.round(clamp((light.x - x - 4) / 24, -1, 1) + (wide ? 3 : 2));
      sprite(['cbb', 'bbb', 'bbb', 'bbb'], x + u, y + 1, { b: ['ink', .02], c: ['white', 1] });
    } else if (eyes > .3) sprite(w === 8 ? ['kkkkkkkk', '.aabbaa.', '..kkkk..'] : ['kkkkkkk', '.aabba.', '..kkk..'], x, y + 2, { a: ['lime', .6], b: ['ink', .02], k: ['ink', .02] });
    else sprite(w === 8 ? ['a......a', 'aa....aa', '.aaaaaa.', '..aaaa..'] : ['a.....a', 'aa...aa', '.aaaaa.', '..aaa..'], x, y + 1, { a: ['violet', .92] });
  };
  e(53, 8); e(75, 7);
  if (S.purr > .5) for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) px(53 + x + dx, 39 + y + dy + sk(56), 'pink', .35);
  // bıyıklar
  const w = Math.sin(t * 3) > .6 ? 1 : 0;
  [[[65,44],[55,43 - w],[46,45]],[[65,47],[56,48],[48,52 + w]]].forEach(p => line(at(p), 'white', .85));
}

function gingerCat(dy, eyes, twitch, t) {
  const at = p => p.map(([x, y]) => [x, y + dy]);
  const fur = (cx, cy, rx, ry, b = 0) => (x, y, e) => { const l = -((x - cx) / rx) * .5 - ((y - cy) / ry) * .7; return ['fur', .5 + b + l * .2 + (hash(x, Math.floor(y / 2)) - .5) * .12 - (e ? .32 : 0), .12]; };
  shape(at([[95,42],[101,25],[109,42]]), fur(102, 36, 8, 10)); shape(at([[99,41],[101.5,31],[106,41]]), () => ['pink', .55]);
  shape(at([[110,47],[127 + twitch,40 - twitch],[121,62]]), fur(118, 50, 9, 11)); shape(at([[113,49],[123.5 + twitch,44 - twitch],[119,58]]), () => ['pink', .5]);
  shape(smooth(at([[83,54],[88,45],[97,40],[108,42],[117,50],[121,61],[118,72],[108,79],[96,79],[86,73],[82,64]])), fur(101, 60, 20, 20));
  // tekir çizgileri
  [[[100,43],[99,49]],[[104,43],[104,50]],[[108,45],[109,50]],[[119,60],[113,61]],[[119,65],[113,65]],[[117,70],[112,69]]].forEach(p => { line(at(p), 'fur', .22); });
  // krem ağız
  shape(smooth(at([[82,60],[87,56],[94,58],[99,63],[99,71],[93,76],[86,73],[82,67]])), (x, y, e) => ['white', .72 - (y - dy - 58) * .014, .1]);
  sprite(['aaa', '.a.'], 85, 58 + dy, { a: ['pink', .42] });
  line(at([[86,61],[86,64],[83,66]]), 'fur', .08); line(at([[86,64],[89,67],[93,67],[96,65]]), 'fur', .08);
  [[91,63],[93,61],[94,64]].forEach(([x, y]) => px(x, y + dy, 'fur', .3));
  const e = (x, y) => {
    if (eyes > .6) eye(x, y + dy - 2, 'blue');
    else if (eyes > .3) sprite(['kkkkkk', '.bbaa.'], x, y + dy, { a: ['blue', .7], b: ['ink', .02], k: ['fur', .02] });
    else sprite(['.aaaa.', 'a....a'], x, y + dy, { a: ['ink', .1] });
  };
  e(87, 51); e(102, 56);
  // kızaran yanak
  if (S.purr > .05) for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) if ((x + y) % 2 === 0 || S.purr > .6) if (!((x === 0 || x === 6) && (y === 0 || y === 3))) px(102 + x, 63 + y + dy, 'pink', .55);
  const w = Math.sin(t * 2.6 + 1) > .6 ? 1 : 0;
  [[[98,68],[108,70 + w],[116,74]],[[98,70],[106,75],[113,80 + w]]].forEach(p => line(at(p), 'white', .95));
}

let sparks = [], hearts = [], clock = 0, touched = -99, petting = 0, stroke = 0, peek = 0, spin = 0, spun = 0, sound = true;
// Küçük efektler ZzFX ile; tarayıcı ilk tıklamadan önce ses çalmaz
const SFX = { chime: [.25,0,880,.01,.05,.25,1,1,0,0,330,.07], plant: [.3,.05,330,.01,.04,.12,1,1,6] };
const play8 = n => { if (sound && typeof zzfx === 'function') try { ZZFX.audioContext.resume(); zzfx(...SFX[n]); } catch (e) {} };
// Tıklayınca gerçek miyav, üzerinde gezinince arada bir müzik kutusu
let audio = null, lastBox = -99, wasOver = false; const clips = {};
async function wake() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C || !window.CAT_SOUNDS) return;
  audio = new C(); audio.resume();
  for (const n in CAT_SOUNDS) clips[n] = await new Promise((ok, no) => audio.decodeAudioData(Uint8Array.from(atob(CAT_SOUNDS[n]), c => c.charCodeAt(0)).buffer, ok, no));
}
function clip(name, rate, volume) {
  if (!sound || !audio || !clips[name]) return;
  const src = audio.createBufferSource(), v = audio.createGain(); src.buffer = clips[name]; src.playbackRate.value = rate; v.gain.value = volume; src.connect(v); v.connect(audio.destination); src.start();
}
async function meow(rate) { lastBox = performance.now() / 1000; await wake(); clip('meow', rate * (.96 + Math.random() * .08), .8); }
// Kedilere gelince bir kez, okşama sürerse en erken 5 saniyede bir
function musicBox(entered) {
  const now = performance.now() / 1000;
  if (!audio || audio.state !== 'running' || now - lastBox < (entered ? 2.5 : 5)) return;
  lastBox = now; clip('box', [1, .891, 1.122, .841][Math.floor(Math.random() * 4)], .3);
}
const overCat = (x, y) => x > 38 && x < 126 && y > 2 && y < 100;
function burst(x, y, n) { for (let i = 0; i < n; i++) hearts.push({ x: x + (Math.random() - .5) * 14, y: y + (Math.random() - .5) * 8, vx: (Math.random() - .5) * 16, vy: -10 - Math.random() * 20, a: 0, l: 2 + Math.random() * 2, big: Math.random() < .55 }); }

// Açılış: karanlık -> altın varak -> çayır -> dökülen pelerin -> taşlar
function assemble() {
  const front = mix(-4, 226, S.pour);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    const x = k - OX, y = j - OY, h = hash(x, y);
    if (when0[i] >= 0) {
      const drip = front - hash(x, 71) * 13 - Math.sin(x * .3) * 3;
      if (y < drip) {
        const near = drip - y;
        if (when0[i] <= S.tiles) { ramp[i] = baseR[i]; val[i] = baseV[i] + (S.tiles - when0[i] < .06 && when0[i] > 0 ? .35 : 0); gold[i] = baseG[i]; }
        else { ramp[i] = ID.gold; gold[i] = 1; val[i] = .5 + ((y & 1) ? .1 : -.06) + (hash(x >> 1, y) - .5) * .26; }
        if (near < 9) { ramp[i] = ID.gold; val[i] = 1.05 - near * .05; }
        continue;
      }
    }
    if (underR[i] === ID.green) {
      const g0 = ground(x), top = mix(H - OY + 14, g0, S.grass) - hash(x, 13) * 9 * (1 - S.grass);
      if (y >= top) { ramp[i] = ID.green; val[i] = y - top < 1.5 ? .9 : underV[i]; gold[i] = .12; continue; }
    }
    const on = h * .55 + hash(Math.floor(x / 11), Math.floor(y / 11)) * .45; // varak kare kare tutunur
    const a = S.leaf * 1.08 - on;
    const sky = underR[i] === ID.bg;
    ramp[i] = ID.bg; gold[i] = a > 0 ? .55 : 0;
    val[i] = a > 0 ? (sky ? underV[i] : .3 + h * .08) + (a < .07 ? .4 : 0) : -.5;
  }
}
// Kediler piksel piksel, merkezden dışa belirir
function reveal(k, cx, cy, R, draw) {
  if (k <= 0) return; if (k >= 1) return draw();
  const a = ramp.slice(), b = val.slice(), c = gold.slice(); draw();
  for (let i = 0; i < ramp.length; i++) if (a[i] !== ramp[i] || b[i] !== val[i]) {
    const x = i % W - OX, y = ((i / W) | 0) - OY, q = k * (R + 12) - Math.hypot(x - cx, y - cy) - hash(x >> 1, y >> 1) * 12;
    if (q < 0) { ramp[i] = a[i]; val[i] = b[i]; gold[i] = c[i]; } else if (q < 3) { ramp[i] = ID.gold; val[i] = .95; }
  }
}

function render(dt) {
  const t = calm ? 2 : clock;
  const building = S.tiles < 1 || S.grass < 1 || S.leaf < 1;
  if (building) assemble(); else { ramp.set(baseR); val.set(baseV); gold.set(baseG); }
  // havada süzülen altın kareler
  if (S.leaf > .6) squares.forEach(q => {
    const span = H + 20, y = (((q.y - t * q.v) % span) + span) % span - OY - 10, x = q.x + Math.round(Math.sin(t * .4 + q.t) * 4), b = .55 + .4 * Math.sin(t * 1.3 + q.t);
    if (y > ground(x) || inside(CLOAK, x, y)) return;
    for (let j = 0; j < q.s; j++) for (let i = 0; i < q.s; i++) px(x + i, y + j, 'gold', b, .5);
  });
  // kuyruklar: öpücükten sonra kalp olur
  const k = S.tail, sw = Math.sin(t * 1.4) * mix(4, 1.2, k), T = (a, b) => a.map((p, i) => [mix(p[0], b[i][0], k) + sw * i / 5, mix(p[1], b[i][1], k)]);
  tail(T([[118,186],[134,184],[143,174],[147,160],[153,150],[160,146]], [[118,186],[143,182],[157,166],[160,151],[153,143],[146,151]]), 'fur', false, t);
  tail(T([[112,182],[128,176],[133,160],[131,146],[127,134],[130,124]], [[112,184],[142,180],[133,165],[131,150],[138,143],[145,151]]), 'ink', true, t);
  if (!building) for (let y = 140; y < 194; y++) for (let x = 108; x < 128; x++) if (inside(CLOAK, x + .01, y + .01)) { const i = (y + OY) * W + x + OX; if (i >= 0 && i < ramp.length && x + OX < W) { ramp[i] = baseR[i]; val[i] = baseV[i]; gold[i] = baseG[i]; } }
  SPIRALS.forEach(([x, y, r], i) => spiral(x, y, grow(r, i, SPIRALS.length), t + spun, i % 2 ? 1 : -1));
  RINGS.forEach(([x, y, r], i) => ring(x, y, grow(r, i, RINGS.length), t + spun));

  // kediler
  const br = Math.round(Math.sin(t * 1.7) * .6), purr = S.purr > .5 && Math.sin(t * 38) > .5 && Math.sin(t * 1.1) > .2 ? 1 : 0;
  const tw = Math.sin(t * .9) > .93 || (petting > .3 && Math.sin(t * 9) > .4) ? 2 : 0, tw2 = Math.sin(t * .7 + 2) > .94 || (petting > .3 && Math.sin(t * 8 + 2) > .4) ? 2 : 0;
  const body = (r, b, cx, cy) => (x, y, e) => [r, b - ((x - cx) + (y - cy)) * .005 + (hash(Math.floor(x / 2), y) - .5) * .16 + (e ? (r === 'ink' ? .22 : -.3) : 0), .1];
  const lx0 = Math.round(mix(-6, 3, S.lean)), ly0 = Math.round(mix(-5, 1, S.lean)) + (purr ? 1 : 0);
  reveal(S.black, 62, 50, 62, () => blackBody());
  reveal(S.ginger, 101, 62, 46, () => {
    shape(smooth([[88,72],[104,74],[116,70],[119,84],[114,97],[98,99],[84,92]]), body('fur', .5, 102, 84));
    gingerCat(br, S.eyes, tw2, t);
  });
  reveal(S.black, 62, 36, 72, () => { blackArm(); blackCat(lx0, ly0, S.eyes, tw, t); });

  // çiçekler rüzgârla birer piksel eğilir
  flowers.forEach(f => {
    if (S.grass < 1 && f.y < mix(H - OY + 14, 150, S.grass) + f.k * 16) return;
    const age = f.born === undefined ? 9 : t - f.born, s = Math.round(Math.sin(t * 1.2 + f.x * .06 + f.t * .15) * 1.2), big = f.k > .84 && f.y > 184 && age > .3, mid = f.k > .42 && age > .15 && S.grass > .5, h = big ? 7 : mid ? 5 : 3;
    line([[f.x, f.y + h + 2], [f.x + s, f.y]], 'green', .8);
    const rows = big ? FLOWER_BIG : mid ? FLOWER : BUD, o = rows[0].length >> 1;
    sprite(rows, f.x + s - o, f.y - o, { a: [f.c, .62 + (f.k - .5) * .25, .15], b: [f.c, .3, .1], c: [f.c === 'gold' ? 'red' : 'gold', .85, .5] });
  });
  sparks = sparks.filter(s => (s.a += dt) < 1.6);
  sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 70 * dt; const n = s.a < .8 ? 2 : 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) px(s.x + i, s.y + j, 'gold', 1 - s.a * .45, .5); });
  hearts = hearts.filter(h => (h.a += dt) < h.l);
  hearts.forEach(h => {
    h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= .985; const v = h.a > h.l * .75 ? .35 : .6;
    sprite(h.big ? HEART : HEART_S, h.x + Math.sin(h.a * 4) * 2, h.y, { a: ['pink', v + .15], b: ['pink', v - .1], c: ['white', 1] });
  });

  // ışık + Bayer
  const d = out.data, lx = Math.round(light.x) + OX, ly = Math.round(light.y) + OY;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4, px0 = x, py0 = y, q = Math.hypot(px0 - lx, py0 - ly), m = gold[i];
    let v = val[i] - .05 + Math.exp(-q * q / 2600) * (.07 + m * .36);
    if (S.wave < 400) { const r = Math.hypot(px0 - S.wx - OX, py0 - S.wy - OY) - S.wave; v += Math.exp(-r * r / 60) * .4 * clamp(1 - S.wave / 260) * (.3 + m); }
    if (S.sheen > 0 && S.sheen < 1 && when0[i] >= 0) { const r = (x - OX) * .8 + (y - OY) - mix(0, 320, S.sheen); v += Math.exp(-r * r / 90) * .55 * (.25 + m); } // pelerinden geçen parıltı
    if (m > .8 && hash(px0, py0 + Math.floor(t * 1.5 + hash(px0, 7) * 9)) > .9975) v += .5;
    const c = PAL[ramp[i]], n = c[clamp(Math.floor(v * c.length + BAYER[(y & 3) * 4 + (x & 3)] * .75), 0, c.length - 1)];
    d[o] = n[0]; d[o + 1] = n[1]; d[o + 2] = n[2]; d[o + 3] = 255;
  }
  g.putImageData(out, 0, 0);
}

function size() {
  const dpr = devicePixelRatio || 1, w = innerWidth * dpr, h = innerHeight * dpr, tall = innerWidth / innerHeight < 1.3;
  scale = Math.max(1, Math.floor(Math.min(h / (tall ? 246 : 212), w / 166)));
  W = Math.ceil(w / scale); H = Math.ceil(h / scale);
  OX = Math.round(W / 2) - (W < 220 ? 82 : 72); OY = tall ? Math.round((H - 246) * .4) + 6 : Math.round((H - 206) / 2);
  stage.width = W; stage.height = H; stage.style.width = W * scale / dpr + 'px'; stage.style.height = H * scale / dpr + 'px';
  out = g.createImageData(W, H); buildScene();
}
const toWorld = e => { const k = (devicePixelRatio || 1) / scale; return [e.clientX * k - OX, e.clientY * k - OY]; };
const ripple = (x, y) => { S.wx = x; S.wy = y; if (window.gsap) gsap.fromTo(S, { wave: 0 }, { wave: 400, duration: 2.6, ease: 'power1.out', overwrite: 'auto' }); };
stage.addEventListener('pointermove', e => { const [ox, oy] = [aim.x, aim.y]; [aim.x, aim.y] = toWorld(e); touched = clock;
  // okşama: kedilerin üstünde gezdikçe birikir
  const over = !calm && S.purr >= 1 && overCat(aim.x, aim.y), entered = over && !wasOver; wasOver = over;
  if (over) {
    musicBox(entered);
    const d = Math.min(20, Math.hypot(aim.x - ox, aim.y - oy)); petting = Math.min(1, petting + d / 90); stroke += d;
    if (stroke > 60) { stroke = 0; burst(aim.x, aim.y - 6, 1); }
  } if (calm) { Object.assign(light, aim); render(0); } });
stage.addEventListener('click', e => {
  if (calm) return;
  const [x, y] = toWorld(e); touched = clock;
  document.dispatchEvent(new MouseEvent('mousemove', { clientX: e.clientX, clientY: e.clientY })); // yavru telefonda da gelsin
  wake(); if (overCat(x, y)) { burst(x, y - 4, 7); meow(x + y * .6 > 118 ? 1.18 : .92); petting = 1; }
  else if (inside(CLOAK, x, y)) { spin = 9; play8('chime'); }               // pelerin: sarmallar hızla döner
  else if (y > ground(x) - 2) {                                              // çayır: çiçek açar
    for (let i = 0; i < 4; i++) flowers.push({ x: Math.round(x + (i ? (Math.random() - .5) * 22 : 0)), y: Math.round(Math.max(ground(x) + 2, y + (i ? (Math.random() - .5) * 12 : 0))), k: i ? Math.random() : .95, c: ['violet', 'red', 'gold', 'white', 'blue', 'pink'][Math.floor(Math.random() * 6)], t: Math.random() * 7, born: clock + i * .12 });
    if (flowers.length > W * 1.5 + 240) flowers.splice(0, 4);
    flowers.sort((a, b) => a.y - b.y); play8('plant'); peek = 2.2;
  } else { for (let i = 0; i < 14; i++) sparks.push({ x, y, vx: (Math.random() - .5) * 90, vy: (Math.random() - .7) * 70, a: 0 }); play8('chime'); peek = 2.2; } // gök: altın saçılır
  ripple(x, y);
});
addEventListener('resize', () => { size(); if (calm) render(0); });

const card = document.getElementById('card');
const finish = () => { Object.assign(S, BUILT, { lean: 1, eyes: 0, tail: 1, purr: 1 }); card.style.visibility = 'visible'; };
size();
// oneko: imleci kovalayan yavru; kimse oynamıyorsa çayırda gezer
const kitten = document.getElementById('oneko'); let stroll = 0;
if (kitten) kitten.style.opacity = 0;
function walk() {
  const k = scale / (devicePixelRatio || 1), x = innerWidth * (.08 + Math.random() * .84), y = Math.min(innerHeight - 40, (184 + OY + Math.random() * 14) * k);
  document.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y }));
}
walk();
const mute = document.getElementById('sound');
mute.addEventListener('click', () => { sound = !sound; mute.setAttribute('aria-pressed', sound); mute.textContent = sound ? 'Sound on' : 'Sound off'; if (sound) meow(1.1); });
let tl;
function play() {
  if (!window.gsap) return finish();
  if (tl) tl.kill(); gsap.killTweensOf(S); hearts = [];
  Object.assign(S, { leaf: 0, grass: 0, pour: 0, tiles: 0, bloom: 0, black: 0, ginger: 0, tails: 0, sheen: -1, lean: 0, eyes: 1, tail: 0, purr: 0, wave: 999 });
  tl = gsap.timeline()
    .set(card, { autoAlpha: 0 }, 0)
    .to(S, { leaf: 1, duration: 2.4, ease: 'power1.in' }, .2)
    .to(S, { grass: 1, duration: 1.7, ease: 'power2.out' }, 2.2)
    .to(S, { pour: 1, duration: 2, ease: 'power1.inOut' }, 3.4)
    .fromTo(S, { sheen: 0 }, { sheen: 1, duration: 1.5, ease: 'none', immediateRender: false }, 5.2)
    .to(S, { tiles: 1, duration: 2, ease: 'none' }, 5.5)
    .to(S, { bloom: 1, duration: 1.8, ease: 'none' }, 6.6)
    .to(S, { black: 1, duration: 1.5, ease: 'power1.out' }, 7.6)
    .to(S, { ginger: 1, duration: 1.4, ease: 'power1.out' }, 8.4)
    .to(S, { tails: 1, duration: 1.1, ease: 'power1.out' }, 8.8)
    .to(S, { eyes: 0, duration: .14, yoyo: true, repeat: 1, ease: 'none' }, 10.3)
    .to(S, { eyes: 0, duration: .8, ease: 'none' }, 11.2)
    .to(S, { lean: 1, duration: 1.3, ease: 'power1.inOut' }, 11.3)
    .call(() => { burst(86, 40, 16); ripple(85, 48); }, null, 12.6)
    .to(S, { purr: 1, duration: .8, ease: 'none' }, 12.6)
    .to(S, { tail: 1, duration: 2, ease: 'power2.inOut' }, 12.7)
    .fromTo(S, { sheen: 0 }, { sheen: 1, duration: 1.8, ease: 'none', immediateRender: false }, 13)
    .call(() => burst(146, 146, 5), null, 14.6)
    .to(card, { autoAlpha: 1, duration: .5, ease: 'steps(4)' }, 13.8);
}
document.getElementById('again').addEventListener('click', () => { wake(); play(); });
if (calm) { finish(); document.getElementById('again').hidden = true; render(0); }
else {
  play();
  let last = performance.now(), acc = 0, nextHeart = 14;
  const loop = now => {
    requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000); last = now; acc += dt;
    if (acc < 1 / 24) return; // piksel animasyonu 24 karede daha doğru hissettirir
    clock += acc;
    if (clock - touched > 4) { aim.x = 72 + Math.sin(clock * .3) * 80; aim.y = 95 + Math.cos(clock * .42) * 75; }
    const k = 1 - Math.exp(-acc * 4); light.x += (aim.x - light.x) * k; light.y += (aim.y - light.y) * k;
    if (S.purr >= 1 && clock > nextHeart) { burst(88, 36, 1); nextHeart = clock + 2.5 + Math.random() * 3; }
    petting = Math.max(0, petting - acc * .5); spin *= Math.exp(-acc * 1.3); spun += spin * acc;
    peek = Math.max(0, peek - acc);
    if (S.purr >= 1) S.eyes = clamp(S.eyes + (peek > 0 && petting < .2 ? 1 : -1) * acc * 7); // merak edip bakarlar
    if (kitten && S.purr >= 1) {
      kitten.style.opacity = 1;
      if (clock - touched > 6 && clock > stroll) { stroll = clock + 5 + Math.random() * 5; walk(); }
    }
    render(acc); acc = 0;
  };
  requestAnimationFrame(loop);
}
window.catScene = { S, get sound() { return { audio, clips, lastBox }; }, burst, render, get tl() { return tl; } };
}
