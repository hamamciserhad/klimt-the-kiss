// Orijinal tablodan kesilen figürleri shader'ın beklediği dokulara çevirir:
// renk, malzeme (fırça kabartması + belirme zamanı) ve fırça izlerinden çıkarılan karakalem taslak.
async function loadFigures() {
  const out = {};
  for (const [name, f] of Object.entries(FIGURES)) {
    const img = new Image(); img.src = f.src; await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const make = (cw = w, ch = h) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c.getContext('2d', { willReadFrequently: true }); };
    const col = make(), mat = make(), ske = make(), soft = make(), tiny = make(w >> 3, h >> 3);
    col.drawImage(img, 0, 0);
    tiny.imageSmoothingQuality = 'high'; tiny.drawImage(img, 0, 0, w >> 3, h >> 3); soft.drawImage(tiny.canvas, 0, 0, w, h);
    const a = col.getImageData(0, 0, w, h).data, b = soft.getImageData(0, 0, w, h).data;
    const m = mat.createImageData(w, h), s = ske.createImageData(w, h);
    for (let i = 0; i < a.length; i += 4) {
      const la = (a[i] + a[i + 1] * 2 + a[i + 2]) / 4, lb = (b[i] + b[i + 1] * 2 + b[i + 2]) / 4, inside = a[i + 3] > 200 && b[i + 3] > 200;
      m.data[i] = 0; m.data[i + 1] = inside ? 128 + (la - lb) * .3 : 128; m.data[i + 2] = f.t * 255; m.data[i + 3] = 255;
      const line = inside ? Math.max(0, lb - la - 7) * 7 : a[i + 3] > 40 && a[i + 3] < 215 ? 200 : 0;
      s.data[i] = s.data[i + 1] = s.data[i + 2] = line; s.data[i + 3] = 255;
    }
    mat.putImageData(m, 0, 0); ske.putImageData(s, 0, 0);
    out[name] = { rect: f.rect, col, mat, ske };
  }
  return out;
}
