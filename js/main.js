(async function () {
  const $ = id => document.getElementById(id), stage = $('stage');
  const fail = msg => { $('wait').textContent = msg; };
  if (!window.THREE || !window.gsap || !window.rough || !window.PoissonDiskSampling || !THREE.UnrealBloomPass) return fail('The libraries did not load. Check your connection and reload the page.');
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas: stage, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return fail('WebGL is turned off in this browser, so the animation cannot run.'); }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600 || gl.capabilities.maxTextureSize < 4096;
  if (document.fonts) await Promise.race([document.fonts.load('600 11px Federo').catch(() => 0), new Promise(r => setTimeout(r, 1200))]);
  await new Promise(r => setTimeout(r, 40)); // bekleme yazısı görünsün

  const world = paintWorld(small ? 2400 : 3840), figures = await loadFigures();
  const tex = (g, premultiply = false) => {
    const t = new THREE.CanvasTexture(g.canvas);
    t.flipY = false; t.premultiplyAlpha = premultiply; t.anisotropy = 4;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };

  const kiss = new THREE.Vector2(556, 128);
  const U = {
    uT: { value: 0 }, uReveal: { value: 0 }, uRad: { value: -200 }, uAmp: { value: 0 }, uBlush: { value: 0 },
    uCalm: { value: calm ? 0 : 1 }, uCam: { value: new THREE.Vector2(500, 500) }, uHalf: { value: new THREE.Vector2(500, 500) },
    uKiss: { value: kiss.clone() }, uLight: { value: new THREE.Vector3(420, 250, 260) }, uSketch: { value: 0 }, uAng: { value: 0 },
    uBurst: { value: 0 }, uScale: { value: 1 }
  };
  const scene = new THREE.Scene();
  const put = (mesh, order) => { mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); };
  const quad = (x, y, w, h) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('aXY', new THREE.BufferAttribute(new Float32Array([x, y, x + w, y, x + w, y + h, x, y + h]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const v3 = s => '#define attribute in\n#define varying out\n#define texture2D texture\n' + s;
  const f3 = s => '#define varying in\n#define texture2D texture\nprecision highp float;\nout vec4 outColor;\n' + s.replace(/gl_FragColor/g, 'outColor');
  const mat = (vs, fs, extra, opt) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v3(vs), fragmentShader: f3(fs), uniforms: Object.assign({}, U, extra), side: THREE.DoubleSide, depthTest: false, depthWrite: false, ...opt });
  const layer = (L, cut, pad, own) => {
    const r = L.rect;
    return new THREE.Mesh(quad(r.x - pad, r.y - pad, r.w + 2 * pad, r.h + 2 * pad), mat(FULL_VERT, PAINT_FRAG, {
      tCol: { value: tex(L.col, cut) }, tMat: { value: tex(L.mat) }, tSke: { value: tex(L.ske) },
      uRect: { value: new THREE.Vector4(r.x, r.y, r.w, r.h) },
      uPx: { value: new THREE.Vector2(1.2 / L.col.canvas.width, 1.2 / L.col.canvas.height) },
      uHead: { value: cut ? 1 : 0 }, uFace: { value: 0 }, uAng: { value: 0 }, uPivot: { value: new THREE.Vector2(470, 92) }, ...own
    }, { transparent: cut }));
  };
  put(layer(world, false, 0), 0);
  put(layer(figures.legs, true, 4), 2); put(layer(figures.arm, true, 4), 2);
  put(layer(figures.upper, true, 4, { uFace: { value: 1 } }), 2);
  put(layer(figures.head, true, 40, { uAng: U.uAng }), 3); // yalnızca erkeğin başı döner

  // Süsler
  const orn = buildOrnaments(), ig = new THREE.InstancedBufferGeometry(), base = quad(-1, -1, 2, 2);
  ig.index = base.index; ig.setAttribute('position', base.attributes.position); ig.setAttribute('aXY', base.attributes.aXY);
  const rgb = h => { const n = parseInt(h.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const inst = (name, size, fn) => ig.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(orn.flatMap(fn)), size));
  inst('iPos', 2, o => [o.x, o.y]); inst('iSize', 2, o => [o.sx, o.sy]);
  inst('iA', 3, o => rgb(o.a)); inst('iB', 3, o => rgb(o.b)); inst('iC', 3, o => rgb(o.c)); inst('iReg', 3, o => o.reg);
  inst('iInfo', 4, o => [o.kind, o.rot, o.t, o.seed]); inst('iMore', 2, o => [o.metal, 0]);
  ig.instanceCount = orn.length;
  put(new THREE.Mesh(ig, mat(ORN_VERT, ORN_FRAG, { tMask: { value: tex(world.mask) }, uRect: { value: new THREE.Vector4(WORLD.x, WORLD.y, WORLD.w, WORLD.h) } }, { transparent: true })), 1);

  // Altın tozu
  const N = small ? 500 : 900, ds = new Float32Array(N * 4), dg = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) ds.set([rnd(), rnd(), rnd(), i < N * .35 ? 0 : 1], i * 4);
  dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  dg.setAttribute('iSeed', new THREE.BufferAttribute(ds, 4));
  put(new THREE.Points(dg, mat(DUST_VERT, DUST_FRAG, {}, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })), 4);

  // Altının çevresine taşan ışık
  const three = new THREE.Camera(), composer = new THREE.EffectComposer(gl);
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .2, .5, .93);
  composer.addPass(new THREE.RenderPass(scene, three)); composer.addPass(bloom);

  // Kamera: zoom 1 = tablonun tamamı
  const cam = { x: 0, y: 0, close: 0 }, aim = { x: 420, y: 250 }, light = { x: 420, y: 250 };
  let W, H, sharp = small ? 1.75 : 2;
  function frameCam() {
    const asp = W / H;
    let hh = 500, hw = hh * asp;
    if (hw < 262) { hw = 262; hh = Math.min(598, hw / asp); hw = hh * asp; }
    if (hw > 898) { hw = 898; hh = hw / asp; }
    const cx = asp < 1 ? 510 : 500, z = 1 - cam.close * (asp < 1 ? .5 : .62);
    U.uHalf.value.set(hw * z, hh * z);
    U.uCam.value.set(cx + (560 - cx) * cam.close, 500 + (hh * z - 14 - 500) * cam.close);
    U.uScale.value = H * gl.getPixelRatio() / (2 * hh * z);
  }
  function size() {
    W = innerWidth; H = innerHeight;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); gl.setSize(W, H, false); frameCam();
    composer.setPixelRatio(gl.getPixelRatio()); composer.setSize(W, H); bloom.setSize(W / 2, H / 2);
  }
  addEventListener('resize', () => { size(); if (calm) draw(); });

  let clock = 0, last = performance.now();
  function draw() {
    U.uT.value = clock; frameCam();
    U.uLight.value.set(light.x, light.y, 260);
    bloom.strength = .16 + U.uAmp.value * .16;
    composer.render();
  }

  // Öpücük dalgası: dokunulan yerden yayılır
  function ripple(x, y, amp = 1) {
    gsap.killTweensOf([U.uRad, U.uAmp]);
    U.uKiss.value.set(x, y);
    gsap.fromTo(U.uRad, { value: 0 }, { value: 1300, duration: 3.4, ease: 'power1.out' });
    gsap.fromTo(U.uAmp, { value: amp }, { value: 0, duration: 3.2, ease: 'power1.in' });
    gsap.fromTo(U.uBurst, { value: 0 }, { value: 1, duration: 3.6, ease: 'none', overwrite: true });
  }

  let playing = false;
  const near = $('near'), again = $('again');
  const zoom = on => {
    near.setAttribute('aria-pressed', on); near.textContent = on ? 'See the whole painting' : 'See their faces';
    document.body.classList.toggle('close', on);
    gsap.to(cam, { close: on ? 1 : 0, duration: calm ? 0 : 2.4, ease: 'power2.inOut', overwrite: true, onComplete: () => calm && draw() });
  };
  let tl;
  const build = () => gsap.timeline({ paused: true, onComplete: () => { playing = false; } })
    .set(U.uKiss.value, { x: kiss.x, y: kiss.y }, 0)
    .fromTo(U.uSketch, { value: 0 }, { value: 1, duration: 2.2, ease: 'none' }, 0)
    .fromTo(U.uReveal, { value: 0 }, { value: 1.2, duration: 9, ease: 'sine.inOut' }, 1.1)
    .fromTo(U.uAng, { value: -.2 }, { value: -.17, duration: 7.6, ease: 'sine.inOut' }, 0)
    .fromTo(light, { x: -150, y: 850 }, { x: 640, y: 180, duration: 8.4, ease: 'sine.inOut' }, 1)
    .fromTo(cam, { close: 0 }, { close: 1, duration: 3.6, ease: 'power2.inOut' }, 5.6)
    .to(U.uAng, { value: 0, duration: 2.3, ease: 'power2.inOut' }, 8.4)
    .fromTo(U.uBlush, { value: 0 }, { value: 1, duration: 2.4, ease: 'sine.out' }, 10.4)
    .call(() => ripple(kiss.x, kiss.y, 1), null, 10.5)
    .to(cam, { close: 0, duration: 4.4, ease: 'power2.inOut' }, 11.7)
    .fromTo('#card', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power2.out' }, 14);

  function play() {
    gsap.killTweensOf([cam, U.uRad, U.uAmp, U.uBurst]);
    U.uAmp.value = 0; U.uBurst.value = 0;
    near.setAttribute('aria-pressed', false); near.textContent = 'See their faces';
    document.body.classList.remove('close');
    if (tl) tl.kill();
    tl = build(); playing = true; tl.play(0);
  }

  const toWorld = e => [U.uCam.value.x + (e.clientX / W * 2 - 1) * U.uHalf.value.x, U.uCam.value.y + (e.clientY / H * 2 - 1) * U.uHalf.value.y];
  let touched = -99;
  stage.addEventListener('pointermove', e => {
    const [x, y] = toWorld(e); aim.x = x; aim.y = y; touched = clock;
    if (calm) { light.x = x; light.y = y; draw(); }
  });
  stage.addEventListener('click', e => { if (!playing && !calm) ripple(...toWorld(e), .8); });
  again.addEventListener('click', play);
  near.addEventListener('click', () => { if (!playing) zoom(near.getAttribute('aria-pressed') !== 'true'); });

  size();
  $('wait').remove();
  window.kissScene = { get tl() { return tl; }, U, cam };
  if (calm) {
    again.hidden = true; U.uSketch.value = U.uBlush.value = 1; U.uReveal.value = 1.2; $('card').style.visibility = 'visible'; draw();
    return;
  }
  // Yavaş ekran kartında çözünürlüğü kademeli düşür
  let frames = 0, since = performance.now(), before = 0, settled = false;
  const adapt = now => {
    if (settled) return;
    if (now - last > 400) { frames = 0; since = now; return; }
    if (++frames < 60) return;
    const ms = (now - since) / frames, real = Math.min(sharp, devicePixelRatio || 1);
    // düşürmek hız kazandırmadıysa darboğaz başka yerde: netliği geri ver
    if (before && ms > before * .9) { sharp = real + .5; settled = true; size(); }
    else if (ms > 21 && real > 1) { before = ms; sharp = Math.max(1, real - .5); size(); }
    else settled = true;
    frames = 0; since = now;
  };
  gl.setAnimationLoop(now => {
    adapt(now);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt;
    if (!playing) {
      // dokunulmadığında ışık kendi kendine dolaşır
      if (clock - touched > 4) { aim.x = 500 + Math.sin(clock * .23) * 420; aim.y = 400 + Math.cos(clock * .31) * 280; }
      const k = 1 - Math.exp(-dt * 3.2); light.x += (aim.x - light.x) * k; light.y += (aim.y - light.y) * k;
      U.uAng.value = Math.sin(clock * .85) * .006 - .004;
    }
    draw();
  });
  play();
})();
