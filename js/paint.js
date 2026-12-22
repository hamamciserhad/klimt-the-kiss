// Tablonun sabit katmanları: Canvas 2D ile çizilir, WebGL'e doku olarak verilir.
// Birimler: tablo 0..1000 x 0..1000, tuval kenarlardan taşar.
const WORLD = { x: -400, y: -100, w: 1800, h: 1200 };

let seed = 7;
const rnd = (a = 1, b) => {
  seed = (seed * 16807) % 2147483647;
  const r = seed / 2147483647;
  return b === undefined ? r * a : a + r * (b - a);
};
const pick = a => a[Math.floor(rnd(a.length))];

// Referans ölçülerinden tablo birimine çeviriler
const P = pts => pts.map(([x, y]) => [x / 1.048, y / 1.048]);
const G = pts => pts.map(([x, y]) => [450 + x / 2.62, 600 + y / 2.62]);

// Noktalardan geçen yumuşak eğri (Catmull-Rom)
function curve(pts, closed = true) {
  const p = new Path2D(), n = pts.length;
  const at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  p.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) p.closePath();
  p.pts = closed ? [...pts, pts[0]] : pts;
  return p;
}
function oval(x, y, rx, ry, rot = 0) {
  const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p;
}

const SHAPE = {
  mantle: P([[525,6],[420,14],[335,38],[300,80],[291,136],[290,230],[284,345],[281,450],[286,565],[296,670],[315,735],[335,795],[356,838],[410,853],[461,857],[515,848],[566,833],[620,806],[670,772],[720,735],[782,690],[776,620],[757,545],[746,461],[728,388],[702,315],[688,262],[692,215],[706,168],[705,126],[686,80],[650,38],[608,14]]),
  robe: P([[366,64],[330,80],[306,110],[296,150],[290,230],[284,345],[281,450],[286,565],[296,670],[315,735],[335,795],[356,838],[410,853],[470,856],[512,846],[514,750],[512,670],[503,585],[498,500],[490,420],[486,370],[488,315],[520,250],[492,225],[508,190],[506,130],[470,124],[430,116],[385,90]]),
  dress: P([[522,215],[560,238],[634,255],[636,300],[628,340],[626,420],[618,520],[620,625],[640,730],[628,802],[566,833],[512,846],[514,750],[512,670],[503,585],[498,500],[490,420],[486,370],[500,290]]),
  meadow: [[-420,790],[-280,768],[-120,776],[0,758],[100,742],[200,715],[290,697],[330,740],[420,790],[560,775],[600,758],[680,715],[735,703],[790,742],[805,800],[815,900],[824,1000],[832,1130],[-420,1130]]
};

function makeLayer(rect, W) {
  const H = Math.round(W * rect.h / rect.w), k = W / rect.w;
  const make = () => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, -rect.x * k, -rect.y * k);
    g.lineCap = g.lineJoin = 'round';
    return g;
  };
  // col: renk, mat: R=metal G=yükseklik B=belirme zamanı, mask: süs bölgeleri, ske: karakalem
  const L = { rect, col: make(), mat: make(), mask: make(), ske: make() };
  const pencil = rough.canvas(L.ske.canvas); // elle çizilmiş karakalem: rough.js
  const all = [L.col, L.mat, L.mask, L.ske];
  L.fill = (path, color, o = {}) => {
    const { metal = 0, h = 128, t = .5, mask = '#000', line = true } = o;
    L.col.fillStyle = color; L.col.fill(path);
    L.mat.fillStyle = `rgb(${metal * 255 | 0},${h},${t * 255 | 0})`; L.mat.fill(path);
    if (mask) { L.mask.fillStyle = mask; L.mask.fill(path); }
    if (line) {
      L.ske.fillStyle = '#000'; L.ske.fill(path);
      if (path.pts) pencil.curve(path.pts, { stroke: '#fff', strokeWidth: .8, roughness: 1.1, bowing: 1, seed: 3 });
      else { L.ske.strokeStyle = '#fff'; L.ske.lineWidth = 1; L.ske.stroke(path); }
    }
  };
  L.line = (path, color, w = 1, o = {}) => {
    L.col.strokeStyle = color; L.col.lineWidth = w; L.col.stroke(path);
    if (o.h) {
      L.mat.strokeStyle = `rgb(${(o.metal ?? 1) * 255 | 0},${o.h},${(o.t ?? .5) * 255 | 0})`;
      L.mat.lineWidth = w; L.mat.stroke(path);
    }
    if (o.sketch) { L.ske.strokeStyle = '#bbb'; L.ske.lineWidth = w; L.ske.stroke(path); }
  };
  L.clip = (path, fn) => { all.forEach(g => { g.save(); g.clip(path); }); fn(); all.forEach(g => g.restore()); };
  L.glow = (x, y, r, rgb, a) => {
    const g = L.col.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    L.col.fillStyle = g; L.col.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  return L;
}

function paintWorld(W) {
  const L = makeLayer(WORLD, W), { x, y, w, h } = WORLD, S = SHAPE;
  const box = new Path2D(); box.rect(x, y, w, h);

  // Zemin: eskimiş altın, serpme varak
  L.fill(box, '#705823', { metal: .45, h: 110, t: .1, line: false });
  for (let i = 0; i < 260; i++) L.glow(rnd(x, x + w), rnd(y, y + h), rnd(50, 170), pick(['150,115,40', '64,48,20', '88,78,40', '165,128,48']), rnd(.05, .2));
  for (let i = 0; i < 170; i++) {
    const s = rnd(28, 62);
    L.col.fillStyle = `rgba(${pick(['190,150,60', '60,44,18', '140,112,50'])},${rnd(.04, .13)})`;
    L.col.fillRect(rnd(x, x + w), rnd(y, y + h), s, s);
  }
  for (let i = 0; i < 26000; i++) {
    const px = rnd(x, x + w), py = rnd(y, y + h);
    const dens = .5 + .5 * Math.sin(px * .021 + Math.sin(py * .013) * 2) * Math.cos(py * .017 + px * .006);
    if (rnd() > dens * .9 + .12) continue;
    const r = rnd() < .01 ? rnd(1.5, 3) : rnd(.3, 1.1), d = oval(px, py, r, r * rnd(.6, 1));
    L.fill(d, pick(['#d9b249', '#c49a38', '#efd277', '#a98330']), { metal: 1, h: 185, t: .12, mask: null, line: false });
  }

  // Çayır
  const meadow = curve(S.meadow);
  L.fill(meadow, '#4d7440', { t: .28, h: 90, mask: '#00f' });
  L.clip(meadow, () => {
    for (let i = 0; i < 9500; i++) {
      const px = rnd(-400, 840), py = rnd(695, 1100), l = rnd(5, 17), a = rnd(-.35, .35);
      const s = curve([[px, py], [px + a * l * .5 + rnd(-1, 1), py - l * .5], [px + a * l, py - l]], false);
      const warm = px > 480 && rnd() < .3;
      L.line(s, warm ? pick(['#b98f35', '#caa544', '#8a7433']) : pick(['#3b6236', '#5f8c4d', '#7da565', '#94b27a', '#2d5236', '#558a64', '#a9ab55', '#7f9b74']), rnd(1.4, 4), { h: rnd(80, 170) | 0, metal: warm ? .6 : .02, t: rnd(.22, .4) });
    }
  });

  // Altın pelerin
  const mantle = curve(S.mantle);
  L.line(mantle, 'rgba(45,32,8,.35)', 9);
  L.fill(mantle, '#cfa637', { metal: 1, h: 140, t: .4, mask: '#0f0' });
  L.clip(mantle, () => {
    for (let i = 0; i < 150; i++) L.glow(rnd(270, 760), rnd(0, 830), rnd(20, 80), pick(['245,212,105', '165,120,30', '228,184,66']), rnd(.08, .26));
    for (let i = 0; i < 1500; i++) {
      const px = rnd(270, 760), py = rnd(0, 830), r = rnd(3, 13), a = rnd(6.3);
      const s = new Path2D(); s.arc(px, py, r, a, a + rnd(.6, 2));
      L.line(s, `rgba(${pick(['120,84,18', '250,222,125'])},.32)`, .8, { h: pick([95, 190]), t: .42 });
    }
  });
  L.line(mantle, '#e9c65a', 2.4, { h: 220, t: .45 });

  // Erkeğin kaftanı: dik altın şeritler
  const robe = curve(S.robe);
  L.fill(robe, '#c99c31', { metal: 1, h: 130, t: .5, mask: '#f00' });
  L.clip(robe, () => {
    for (let cx = 262; cx < 500;) {
      const cw = rnd(9, 24);
      for (let cy = 40; cy < 830;) {
        const ch = rnd(18, 66), b = new Path2D(), k = rnd(-2, 2);
        b.moveTo(cx, cy + k); b.lineTo(cx + cw, cy - k); b.lineTo(cx + cw, cy + ch - k); b.lineTo(cx, cy + ch + k); b.closePath();
        L.fill(b, pick(['#d9ae3b', '#c4962c', '#e6c052', '#b08428', '#d3a433', '#c8a447', '#a98334', '#dfb846']), { metal: 1, h: rnd(105, 165) | 0, t: rnd(.46, .58), mask: null, line: false });
        L.line(b, 'rgba(95,64,14,.4)', .7, { h: 85, t: .5 });
        if (rnd() < .35) for (let j = 1; j < cw / 2.4; j++) {
          const s = new Path2D(); s.moveTo(cx + j * 2.4, cy); s.lineTo(cx + j * 2.4 + rnd(-1, 1), cy + ch);
          L.line(s, 'rgba(100,70,16,.3)', .6, { h: 95, t: .52 });
        }
        cy += ch;
      }
      cx += cw;
    }
    // Kolun iri sarmallı kıvrımı
    const cuff = curve(P([[282,364],[330,358],[380,372],[432,400],[492,412],[494,430],[420,428],[340,420],[282,418]]));
    L.fill(cuff, '#d8ae3e', { metal: 1, h: 160, t: .55, mask: null });
    L.line(cuff, '#8f681d', 1.2);
  });
  L.line(robe, '#a47a24', 1.3, { h: 200, t: .5 });

  // Kadının elbisesi: dalgalı dik çizgiler
  const dress = curve(S.dress);
  L.fill(dress, '#d9b144', { metal: 1, h: 140, t: .6, mask: '#0f0' });
  L.clip(dress, () => {
    for (let i = 0; i < 40; i++) L.glow(rnd(465, 610), rnd(230, 800), rnd(20, 50), pick(['250,220,120', '176,128,36']), .22);
    for (let i = 0; i < 48; i++) {
      const bx = 462 + i * 3.3, pts = [];
      for (let py = 215; py < 830; py += 12) pts.push([bx + Math.sin(py * .045 + i * .22) * 2.6 + Math.sin(py * .013) * 5, py]);
      L.line(curve(pts, false), 'rgba(128,88,22,.5)', .8, { h: 90, t: .62 });
    }
    const silver = curve(G([[110,45],[205,52],[212,150],[195,250],[118,248]]));
    L.fill(silver, '#bdb6a4', { metal: .7, h: 165, t: .65, mask: null });
    [[515,272,30,30],[593,275,14,25],[556,359,45,37],[506,452,27,25],[568,567,25,24],[555,710,40,30],[473,376,8,20]].forEach(([a, b, c, d]) => {
      const e = oval(a, b, c, d);
      L.fill(e, '#7f9d7c', { h: 120, t: .64, mask: '#0f0' });
      L.clip(e, () => { for (let i = 0; i < 40; i++) L.fill(oval(rnd(a - c, a + c), rnd(b - d, b + d), rnd(2, 6), rnd(2, 5), rnd(3)), pick(['#5f8d72', '#9db592', '#cfcdb2', '#6e9c86']), { h: rnd(100, 150) | 0, t: .64, mask: null, line: false }); });
    });
  });
  L.line(dress, 'rgba(130,92,28,.6)', 1);

  // Etekten çayıra dökülen altın sarmaşıklar
  VINES.forEach(v => L.line(curve(v, false), '#d3a53a', 1.8, { h: 215, t: .32 }));
  // İmza yerine ithaf
  L.col.font = '600 11px Federo, serif'; L.col.fillStyle = '#b9802f';
  L.col.fillText('AFTER', 922, 896); L.col.fillText('KLIMT', 922, 908);
  return L;
}

const VINES = [
  G([[735,180],[745,280],[790,430],[838,600],[842,800],[836,1300]]),
  G([[780,280],[850,420],[888,580],[882,760],[895,860],[850,920]]),
  G([[630,200],[632,340],[655,480],[640,620],[665,780],[640,900],[660,1300]]),
  G([[490,260],[500,400],[560,470],[600,600],[575,720]]),
  G([[392,480],[395,620],[430,700],[398,830],[405,1000],[395,1300]]),
  G([[520,560],[522,720],[555,860],[530,980],[545,1300]]),
  G([[210,560],[220,720],[205,860],[250,960],[300,960]]),
  G([[310,600],[315,760],[335,900],[320,1300]]),
  G([[700,560],[702,760],[730,800],[836,800]]),
  G([[745,470],[760,560],[730,700],[742,780]])
];
