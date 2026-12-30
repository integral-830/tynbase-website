// The homepage picture: one seed splits into 32 runs, and what each run writes falls into the report below as light.
import { calm, flow } from "./env.js";
const cv = document.querySelector("[data-hero]");
if (cv) {
  const N = 32, G = [122, 189, 252], R = [255, 142, 122], A = [242, 189, 98], rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10), rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const kind = (k) => k === 9 || k === 22 ? 1 : k === 27 ? 2 : 0, TONES = [G, R, A];
  // Brightness to colour: deep, then the tone itself, then nearly white where the light is strongest.
  const LUT = [[[17, 50, 80], G, [240, 247, 254]], [[92, 30, 22], R, [241, 243, 247]], [[86, 58, 14], A, [255, 244, 220]]].map((s) => Uint32Array.from({ length: 256 }, (_, i) => { const u = i / 255, q = u < 0.55 ? [s[0], s[1], u / 0.55] : [s[1], s[2], (u - 0.55) / 0.45], c = q[0].map((v, j) => Math.round(v + (q[1][j] - v) * q[2])), a = Math.round(255 * Math.min(1, u * 2.1)); return ((a << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; }));
  const g = cv.getContext("2d"), off = document.createElement("canvas"), og = off.getContext("2d"), sheet = document.createElement("canvas"), sg = sheet.getContext("2d");
  let W = 0, H = 0, d = 1, root = 1, P = 5, nx = 0, ny = 0, img, px, grain, env, tint, heat, X, lines, mask, lift = 1, quiet = [0, 0], drops = [], t = 0, last = 0, raf = 0, seen = false, next = 0, n = 0;
  const size = () => {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H))); root = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; cv.width = sheet.width = Math.round(W * d); cv.height = sheet.height = Math.round(H * d);
    // Keep clear of the words: beside them where there is room, faded behind them where there is not.
    const box = cv.getBoundingClientRect(), range = document.createRange(); let tr = 0, tt = H, tb = 0; for (const el of cv.parentNode.querySelectorAll("h1,.lead,.acts,.flag")) { range.selectNodeContents(el); for (const b of el.matches(".flag") ? [el.getBoundingClientRect()] : range.getClientRects()) { if (!el.matches(".flag")) tr = Math.max(tr, b.right - box.left); tt = Math.min(tt, b.top - box.top); tb = Math.max(tb, b.bottom - box.top); } }
    const edge = Math.min(W, W / 2 + 720 * root), room = edge - tr, small = room < 300; P = small ? Math.max(2, Math.round(W / 128 * d) / d) : Math.max(2, Math.min(Math.round(5 * root * d), Math.floor((room + 24 * root) / N / 4 * d)) / d);
    const gap = P * 4, span = gap * N, left = Math.round((small ? (W - span) / 2 : Math.max(edge - span - P, Math.min(tr + 4 * root, W - span - P))) / P) * P, mid = left + span / 2 - P / 2; nx = Math.ceil(W / P); ny = Math.ceil(H / P); off.width = nx; off.height = ny; img = og.createImageData(nx, ny); px = new Uint32Array(img.data.buffer);
    const c0 = Math.round(left / P), cols = Math.ceil(nx / 4) + 1, shift = c0 % 4; env = new Float32Array(nx); tint = new Uint8Array(nx); heat = new Float32Array(cols + 1);
    for (let x = 0; x < nx; x++) { const u = (x * P - mid) / span, k = Math.floor((x - c0) / 4); env[x] = (small ? 0.85 : 1) * Math.exp(-((u / 0.52) ** 2)) + 0.2 * Math.exp(-(((u + 0.72) / 0.5) ** 2)); tint[x] = k >= 0 && k < N ? kind(k) : 0; }
    grain = Float32Array.from({ length: nx * ny }, (_, i) => rnd(i % nx, Math.floor(i / nx))); size.shift = shift; size.col = (k) => Math.floor((c0 - shift) / 4) + k;
    const m = document.createElement("canvas"), q = Math.round(P * d), dot = q - Math.max(1, Math.round(q * 0.34)); m.width = m.height = q; m.getContext("2d").fillRect(0, 0, dot, dot); mask = sg.createPattern(m, "repeat");
    const y0 = H * 0.1, step = H * 0.115, lx = (k) => left + k * gap + P * 1.35;
    X = (k, y) => { let x = 0; for (let l = 0; l <= 5; l++) { const z = 2 ** (5 - l), b = Math.floor(k / z) * z, c = (lx(b) + lx(b + z - 1)) / 2; x = l ? x + (c - x) * ease((y - y0 - (l - 1) * step) / step) : c; } return x; };
    lines = document.createElement("canvas"); lines.width = cv.width; lines.height = cv.height; const w = lines.getContext("2d"); w.scale(d, d); w.lineCap = "round";
    for (let l = 0; l <= 5; l++) for (let b = 0; b < 2 ** l; b++) {
      const k = b << (5 - l), from = l ? y0 + (l - 1) * step : 0, to = l === 5 ? H : l ? y0 + l * step : y0, c = TONES[l === 5 ? kind(k) : 0], v = w.createLinearGradient(0, from, 0, to), a = [0.05, 0.52, 0.46, 0.4, 0.34, 0.28];
      v.addColorStop(0, rgba(c, a[l])); v.addColorStop(l === 5 ? 0.45 : 1, rgba(c, l === 5 ? 0.16 : a[Math.min(5, l + 1)])); if (l === 5) v.addColorStop(1, rgba(c, 0.3)); w.strokeStyle = v; w.lineWidth = (1.35 - l * 0.07) * root; w.beginPath(); w.moveTo(X(k, from), from); for (let y = from + 3; y < to && (l < 5 || y < from + step); y += 3) w.lineTo(X(k, y), y); w.lineTo(X(k, to), to); w.stroke();
    }
    // The points where a copy is made.
    for (let l = 0; l < 5; l++) for (let b = 0; b < 2 ** l; b++) { const y = y0 + l * step, x = X(b << (5 - l), y), s = (l ? 2.1 : 3.2) * root; w.fillStyle = l ? rgba([183, 219, 255], 0.8 - l * 0.13) : "#f5faff"; w.fillRect(x - s, y - s, 2 * s, 2 * s); }
    if (small) { w.globalCompositeOperation = "destination-out"; const v = w.createLinearGradient(0, tt - 40, 0, tb + 20); v.addColorStop(0, "#0000"); v.addColorStop(0.12, "#090f1ccc"); v.addColorStop(0.9, "#090f1ccc"); v.addColorStop(1, "#0000"); w.fillStyle = v; w.fillRect(0, tt - 40, W, tb - tt + 60); }
    lift = small ? Math.min(0.62, 1.6 * (H - tb) / H) : 1; quiet = small ? [tt - 12, tb + 12] : [0, 0];
  };
  const paint = () => {
    const T = calm ? 7 : t, rise = ease((T - 0.15) / 1.5), sh = size.shift; px.fill(0);
    for (let x = 0; x < nx; x++) {
      const e = env[x], at = x - sh, bar = ((at % 4) + 4) % 4, c = Math.floor(at / 4) + (sh ? 1 : 0), u = c * 0.115, hot = heat[Math.max(0, Math.min(heat.length - 1, c))];
      const w = 0.5 + 0.5 * Math.sin(u * 5.1 + T * 0.42 + 1.8 * Math.sin(u * 2.3 - T * 0.27)), v = 0.55 + 0.45 * rnd(c, 5), h = rise * (1 + flow.p * 0.55) * (0.03 + (tint[x] ? 0.26 : 0.42) * e * (0.24 + 0.76 * w * w) * v + hot * 0.1) * lift, k = Math.min(1.05, e * (0.36 + 0.66 * w) * (0.6 + 0.4 * v)) + hot * 0.45, L = LUT[tint[x]];
      if (bar === 3 || k < 0.012) continue;
      // Above this height the light is too faint to see, so it is not worked out.
      for (let y = Math.max(0, ny - Math.ceil(3 * h * ny)); y < ny; y++) {
        const i = y * nx + x; const q = (ny - 1 - y) / ny, r = grain[i]; let a = k * Math.exp(-q / h * 1.5); a = a * (0.62 + 0.6 * r); if (r > 0.25 + a * 2.6) a *= 0.3; px[i] = a > 0.012 ? L[a > 1 ? 255 : a * 255 | 0] : 0;
      }
    }
    og.putImageData(img, 0, 0); const q = Math.round(P * d); sg.globalCompositeOperation = "copy"; sg.imageSmoothingEnabled = false; const y1 = sheet.height - ny * q; sg.drawImage(off, 0, y1, nx * q, ny * q); sg.globalCompositeOperation = "destination-in"; sg.save(); sg.translate(0, y1); sg.fillStyle = mask; sg.fillRect(0, 0, sheet.width, ny * q); sg.restore();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    // Leaving the page top, the branches empty from the seed down and the light in the report grows.
    const gone = flow.p * 0.94, show = ease(T / 1.7) * cv.height; if (show > 1) g.drawImage(lines, 0, 0, cv.width, show, 0, 0, cv.width, show);
    if (gone > 0.004) { const y = gone * cv.height, v = g.createLinearGradient(0, y - 90 * d, 0, y + 30 * d); v.addColorStop(0, "#090f1c"); v.addColorStop(1, "#0000"); g.globalCompositeOperation = "destination-out"; g.fillStyle = v; g.fillRect(0, 0, cv.width, y + 30 * d); g.globalCompositeOperation = "source-over"; }
    // A soft bloom under the cells, from the same picture.
    g.globalAlpha = 0.34; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "low"; g.drawImage(off, 0, y1, nx * q, ny * q); g.globalAlpha = 1; g.drawImage(sheet, 0, 0);
    g.scale(d, d); for (const z of drops) { const c = TONES[z.c], tail = 54 * root; for (let i = 8; i >= 0; i--) { const y = z.y - i * tail / 8; if (y < gone * H || y > H || (y > quiet[0] && y < quiet[1])) continue; const s = (i ? 1.6 : 2.4) * root; g.fillStyle = i ? rgba(c, 0.75 * (1 - i / 9) ** 1.5) : "#edf6fe"; g.fillRect(X(z.k, y) - s / 2, y - s, s, s * 2); } }
  };
  const loop = (now) => {
    raf = 0; if (!last) last = now; const gone = now - last;
    if (gone > (t < 2.6 ? 14 : 30)) {
      const dt = Math.min(0.12, gone / 1000); last = now; t += dt;
      if (t > 1.5 && t > next) { next = t + 0.1 + rnd(n, 2) * 0.22; const k = Math.floor(rnd(n, 1) * N); drops.push({ k, y: H * 0.02, v: (210 + rnd(n, 3) * 150) * root, c: kind(k), hit: 0 }); n++; }
      for (const z of drops) { z.y += z.v * dt * (0.6 + z.y / H); if (z.y >= H * 0.99 && !z.hit) { z.hit = 1; const c = size.col(z.k) + 1; if (heat[c] !== undefined) heat[c] = 1; } }
      drops = drops.filter((z) => z.y < H + 60 * root); for (let c = 0; c < heat.length; c++) heat[c] = Math.max(0, heat[c] - dt * 1.1); paint();
    }
    if (seen && !document.hidden && !document.documentElement.classList.contains("still")) raf = requestAnimationFrame(loop);
  };
  const kick = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (!seen || document.hidden || !W) return; if (calm) paint(); else if (document.documentElement.classList.contains("still")) { t = Math.max(t, 4); paint(); } else raf = requestAnimationFrame(loop); };
  size(); if (document.fonts?.status === "loading") document.fonts.ready.then(() => { size(); kick(); }); new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }, { rootMargin: "40px" }).observe(cv);
  let w = 0; new ResizeObserver(() => { clearTimeout(w); w = setTimeout(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) { size(); drops = []; if (W) paint(); kick(); } }, 80); }).observe(cv);
  addEventListener("tyn:still", kick); addEventListener("tyn:view", kick); document.addEventListener("visibilitychange", kick);
}
