// Hareketli süsler: her biri GPU'da ayrı ayrı canlanan binlerce küçük parça.
const KIND = { rect: 0, oval: 1, rings: 2, spiral: 3, flower: 4, tri: 5, frame: 6, dab: 7 };

function buildOrnaments() {
  const out = [];
  const R = [1, 0, 0], D = [0, 1, 0], M = [0, 0, 1], ANY = [1, 1, 1], FREE = [0, 0, 0];
  const add = (kind, x, y, sx, sy, a, b, c, t, reg = ANY, rot = 0, metal = 0) =>
    out.push({ kind: KIND[kind], x, y, sx, sy, a, b, c, t, reg, rot, metal, seed: rnd() });
  const K = '#1d1814', W = '#e9dfc2', S = '#a39d92', GOLD = '#dcb142';

  // Kaftanın siyah-beyaz dikdörtgenleri
  const big = [[377,177,26,50],[340,730,14,39],[475,751,13,37],[303,505,10,30],[452,556,12,29],[395,434,13,30],[386,281,14,17],[294,611,8,27],[303,196,14,32],[472,132,8,17]];
  big.forEach(([x, y, w, h]) => add('rect', x, y, w, h, K, K, K, .62, R, rnd(-.04, .04)));
  const hit = (x, y, w, h) => big.some(b => Math.abs(b[0] - x) < b[2] + w + 2 && Math.abs(b[1] - y) < b[3] + h + 2)
    || (y > 340 && y < 412 && y > 330 + (x - 268) * .14 && y < 405 + (x - 268) * .06);
  const swirl = (x, y) => ((x - 388) / 42) ** 2 + ((y - 540) / 78) ** 2 < 1 && x < 425; // sarmalların alanı boş kalsın
  const placed = [];
  for (let i = 0; i < 2600 && placed.length < 235; i++) {
    const thin = rnd() < .75, w = thin ? rnd(2.4, 5.5) : rnd(6, 10), h = thin ? rnd(9, 24) : rnd(5, 13);
    const x = rnd(272, 490), y = rnd(75, 815);
    if (hit(x, y, w, h) || swirl(x, y) || placed.some(p => Math.abs(p[0] - x) < p[2] + w + 2.5 && Math.abs(p[1] - y) < p[3] + h + 2.5)) continue;
    placed.push([x, y, w, h]);
    const q = rnd();
    const [a, b] = q < .36 ? [K, K] : q < .56 ? [W, K] : q < .7 ? [K, W] : q < .86 ? [S, S] : q < .94 ? [W, W] : ['#8f6a20', '#b98c2c'];
    add('rect', x, y, w, h, a, b, b, rnd(.6, .74), R, rnd(-.07, .07), a === S ? .7 : 0);
  }
  [[395,425],[395,445],[303,490],[303,520],[452,550],[452,565]].forEach(([x, y]) => [-17, 17].forEach(d => add('oval', x + d, y, 3.6, 3.2, W, K, W, .72, R)));

  // Kaftan ve pelerin sarmalları
  [[308,68,20],[292,102,13],[335,48,13],[372,28,12],[300,365,14],[330,372,13],[356,384,12],[384,392,11],[412,398,10],[440,402,9],[312,390,10],[390,562,27],[372,475,19],[398,500,13],[368,520,13],[416,585,14],[374,592,13],[366,548,9]].forEach(([x, y, r]) =>
    add('spiral', x, y, r, r, '#9a7020', '#f4d474', GOLD, rnd(.6, .72), ANY, rnd(6), 1));

  // Pelerinin iç içe halkaları
  const rings = [[612,322,20,S],[656,362,18,'#c8452b'],[605,416,26,W],[623,471,38,S],[674,405,16,S],[612,362,20,'#c8452b'],[681,500,18,'#c8452b'],[659,551,43,'#c8452b'],[610,515,20,W],[611,585,24,S],[656,601,24,'#c8452b'],[714,605,27,S],[654,649,25,S],[658,437,14,'#c8452b'],[636,232,12,S],[637,260,13,S],[620,283,11,W],[648,290,9,'#c8452b'],[660,320,14,W],[690,450,15,W],[700,555,17,W],[690,655,15,'#c8452b'],[618,655,13,GOLD],[635,410,13,GOLD],[722,560,9,S],[632,545,10,GOLD],[680,580,10,GOLD],[626,330,9,GOLD],[690,615,11,W],[638,630,12,'#c8452b'],[700,490,10,GOLD],[642,385,12,GOLD],[600,455,9,GOLD]];
  rings.forEach(([x, y, r, c]) => add('rings', x, y, r, r * .94, '#94691b', '#f3d272', c, rnd(.52, .68), D, rnd(6), 1));

  // Elbisedeki çiçek kümeleri
  const RED = ['#d5422a', '#e2603c'], PUR = ['#6c2f86', '#8f3f9e', '#a03a66'], BLU = ['#2b3fb0', '#3f57cc'];
  const cluster = (cx, cy, rx, ry, n, r, cols, t) => {
    const mine = [];
    for (let i = 0; i < 900 && mine.length < n; i++) {
      const a = rnd(6.3), q = Math.sqrt(rnd()), x = cx + Math.cos(a) * q * rx, y = cy + Math.sin(a) * q * ry;
      if (mine.some(m => Math.hypot(m[0] - x, m[1] - y) < r * 1.75)) continue;
      mine.push([x, y]);
      const c = pick(cols);
      add('oval', x, y, r * rnd(.95, 1.25), r * rnd(.8, 1), c, pick(['#eadfca', '#e3b8a0', '#c9d2b0']), pick([c, '#262049', '#3a2060']), t + rnd(.08), D, rnd(-.3, .3));
    }
  };
  cluster(515, 272, 25, 25, 11, 8.5, RED, .74);
  cluster(593, 275, 9, 20, 6, 6.5, PUR.concat(BLU), .75);
  cluster(556, 359, 38, 31, 15, 8.8, PUR.concat(BLU, ['#a8325c']), .76);
  cluster(506, 452, 22, 20, 11, 7.4, BLU, .77);
  cluster(568, 567, 20, 19, 9, 7.4, BLU.concat(PUR), .78);
  cluster(555, 710, 34, 25, 17, 8, RED.concat(RED, BLU), .79);
  cluster(473, 376, 5, 16, 4, 6, PUR, .77);

  // Göğüsteki kareler
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
    const x = 545 + c * 13 + rnd(-2, 2), y = 238 + r * 12 + c * 1.5;
    if (x < 580 || r < 1) add('frame', x, y, rnd(3.6, 5.4), rnd(3.6, 5), pick(['#6d6394', '#7d7488', '#5a5488']), GOLD, GOLD, rnd(.72, .8), D, rnd(-.1, .1));
  }
  // Elbiseye serpili halkalar ve minik kareler
  [[566,316,9,W],[572,500,14,W],[573,656,14,W],[534,660,11,'#3d8a5c'],[497,527,10,S],[552,478,11,GOLD],[517,500,8,GOLD],[560,525,8,GOLD],[544,592,9,GOLD],[592,318,8,'#8fa0a8'],[550,415,8,GOLD],[520,415,8,GOLD],[551,612,9,'#8fa0a8'],[590,690,9,'#8fa0a8'],[532,625,7,W],[500,550,8,S],[525,760,9,GOLD],[585,625,6,W]].forEach(([x, y, r, c]) =>
    add('oval', x, y, r * 1.1, r, pick(['#7d93a3', '#a9853a', '#cfc4a0']), c, pick(['#3d8a5c', GOLD, '#c8452b', '#6b6353']), rnd(.72, .82), D, rnd(-.3, .3)));
  for (let i = 0; i < 80; i++) add('rect', rnd(485, 605), pick([rnd(385, 430), rnd(480, 545), rnd(590, 680), rnd(735, 800)]), 2, 2, K, pick([W, GOLD]), GOLD, rnd(.74, .84), D, rnd(1.5));

  // Çayır: dizili değil, uzaktan yakına büyüyen çiçekler
  const meadowTop = x => x < 290 ? 758 - Math.max(0, x) * .2 + Math.min(0, x) * -.03 : x < 420 ? 740 + (x - 290) * .6 : x < 560 ? 812 - (x - 420) * .25 : x < 735 ? 780 - (x - 560) * .43 : 720 + (x - 735) * .6;
  // Poisson disk örneklemesi: çiçekler sık ama üst üste yığılmadan dağılır
  const fl = new PoissonDiskSampling({ shape: [1230, 420], minDistance: 9, maxDistance: 13, tries: 12 }, () => rnd()).fill()
    .map(([x, y]) => [x - 400, y + 690]).filter(([x, y]) => y > meadowTop(x));
  fl.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
    const k = .7 + (y - 700) / 700, q = rnd(), t = .32 + rnd(.2);
    if (q < .34) add('flower', x, y, 6.6 * k, 6.6 * k, pick(['#4a5fc4', '#6c85da', '#8aa0e0', '#3346ad']), '#eee6bd', '#d9a93a', t, M, rnd(6));
    else if (q < .55) add('dab', x, y, 5.4 * k, 4.6 * k, pick(['#e0c33f', '#ead668', '#d2a32f']), '#fff', '#fff', t, M, rnd(3));
    else if (q < .66) add('dab', x, y, 4.6 * k, 5.4 * k, pick(['#e8e2c4', '#d9d6b8']), '#fff', '#fff', t, M, rnd(3));
    else if (q < .73) add('dab', x, y, 5.4 * k, 12 * k, pick(['#8e5bb8', '#a77bcb', '#7a48a4']), '#fff', '#fff', t, M, rnd(-.25, .25));
    else if (q < .78) add('dab', x, y, 4 * k, 4 * k, pick(['#b0673a', '#a85a3a']), '#fff', '#fff', t, M, rnd(3));
    else add('dab', x, y, 3 * k, 10 * k, pick(['#6f9c57', '#8db376', '#3f6b3d', '#a4bb87']), '#fff', '#fff', t, M, rnd(-.5, .5));
  });
  [[450,872],[372,926],[362,972],[384,900],[405,892],[514,965],[554,868],[555,805],[625,800],[196,870],[90,905],[40,960],[-60,860],[-150,930],[-240,840],[-330,960],[160,965],[270,890],[290,820],[-20,1010],[480,1020],[230,1030],[-190,1030],[660,960]].forEach(([x, y]) =>
    add('flower', x, y, rnd(15, 21), rnd(15, 21), pick(['#8d5cb6', '#a076cb', '#74479f']), '#c9a53a', '#2f2438', rnd(.44, .55), M, rnd(6)));

  // Sarmaşıktaki altın üçgenler
  VINES.forEach(v => {
    for (let i = 0; i < v.length - 1; i++) {
      const [a, b] = [v[i], v[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 0; d < len; d += 8.5) [-1, 1].forEach(s => {
        if (rnd() < .22) return;
        const k = d / len, x = a[0] + (b[0] - a[0]) * k + s * rnd(5, 10), y = a[1] + (b[1] - a[1]) * k + rnd(-2, 2);
        const open = rnd() < .28;
        add('tri', x, y, 4.2, 4.2, open ? '#3f7d4b' : pick(['#dcae3d', '#c99a32', '#edc75c']), open ? '#d8b24a' : '#dcae3d', '#fff', .7 + rnd(.16) + (y - 700) / 3500, FREE, rnd(-.25, .25), open ? .2 : 1);
      });
    }
  });

  return out;
}
