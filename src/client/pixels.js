// Pixel pictures. Each one is computed as a tiny image, one value per dot, and scaled up in a single draw.
import { $$, calm } from "./env.js";
const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const TONES = ["#7abdfc", "#ff8e7a", "#f2bd62"];
const LUT = [[122, 189, 252], [255, 142, 122], [242, 189, 98]].map(([r, g, b]) => Uint32Array.from({ length: 256 }, (_, a) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0));

// Every picture arrives in about two seconds and then keeps moving for as long as it is on screen.
const PICS = {
  // A database under load. Every 5.12 seconds a flush passes through the bars, the period that was measured.
  load: (put, nx, ny, t) => {
    const wave = ((t % 5.12) / 1.5) * 1.3 - 0.15;
    for (let b = 0; b * 5 < nx; b++) {
      const u = (b * 5) / nx, hit = Math.exp(-(((u - wave) / 0.09) ** 2)), goal = 0.16 + 0.6 * (0.5 + 0.5 * Math.sin(b * 0.55 + 1 + t * 0.21)) * (0.55 + 0.45 * rnd(b, 2)) + 0.07 * Math.sin(t * (0.9 + rnd(b, 4)) + b * 2.1) + hit * 0.2, h = Math.min(0.98, goal) * ease((t - b * 0.035) / 1.3) * ny;
      for (let i = 0; i < 4; i++) for (let j = 0; j < h; j++) { const top = 1 - j / h; put(b * 5 + i, ny - 1 - j, Math.min(1, (h - j < 1.6 ? 0.95 : rnd(b * 5 + i, j) > top * 1.1 - 0.15 ? 0.16 + 0.4 * (1 - top) : 0.07) + hit * 0.35), 0); }
    }
  },
  // A log: the newest line is written at the bottom and the older ones move up.
  log: (put, nx, ny, t) => {
    const R = Math.ceil(ny / 4), late = Math.max(0, t - 1.8) / 0.62, s = Math.floor(late), p = late - s;
    for (let r = 0; r < R; r++) {
      const id = r + s, end = nx * (r === R - 1 ? (t < 1.8 ? 0 : ease(p * 1.15)) : Math.min(1, Math.max(0, t * 1.3 - r * 0.05))), age = Math.max(0, 1 - (R - 2 - r + p) / 5); let x = 2 + Math.floor(rnd(id, 1) * 3) * 4;
      for (let k = 0; x < nx && k < 60; k++) { const w = 2 + Math.floor(rnd(id, k + 5) * 15), c = rnd(id * 3, k) > 0.955 ? 1 : 0, v = c ? 0.95 : Math.min(1, 0.14 + 0.6 * rnd(k, id) ** 2 + age * 0.3); for (let i = 0; i < w && x + i < end; i++) { const head = r === R - 1 && end - x - i < 3 ? 1 : v; put(x + i, r * 4, head, c); put(x + i, r * 4 + 1, head * 0.75, c); } x += w + 2; }
    }
  },
  // A search that passes over the records again and again. The ones that match light up behind it and fade.
  scan: (put, nx, ny, t) => {
    const T = 4.4, round = Math.floor(t / T), at = (t / T - round) * 1.25;
    for (let c = 0; c * 7 < nx; c++) for (let r = 0; r * 5 < ny; r++) {
      const u = (c * 7) / nx, gone = u < at ? at - u : at + 1.25 - u, q = u < at ? round : round - 1, hit = q >= 0 && rnd(c + 3 + q * 17, r * 1.3 + q) > 0.83, edge = Math.max(0, 1 - Math.abs(at - u) * 9), v = (hit ? (0.55 + 0.4 * rnd(r, c)) * Math.max(0, 1 - gone / 1.05) : 0) + 0.09 + 0.07 * rnd(c, r) + edge * 0.35;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) put(c * 7 + i, r * 5 + j, Math.min(1, v), 0);
    }
  },
  // The steps as a staircase, lit where tests have run. Checks keep climbing the lit ones.
  steps: (put, nx, ny, t, cv) => {
    const s = cv.dataset.steps, w = Math.max(2, Math.floor(nx / s.length)), x0 = nx - w * s.length;
    for (let k = 0; k < s.length; k++) {
      const h = Math.round((0.12 + 0.8 * k / s.length) * ny * ease((t - k * 0.03) / 0.7)), lit = s[k] === "i", glow = Math.max(0, 1 - Math.abs(((t * 1.5) % (s.length + 4)) - k - 1) / 1.6);
      for (let i = 0; i < w; i++) {
        const x = x0 + k * w + i, sp = 7 + rnd(x, 1) * 13, pos = (t * sp + rnd(x, 2) * 90) % (h + 26);
        for (let j = 0; j < h; j++) { const top = h - 1 - j, tail = pos - j, run = lit && tail >= 0 && tail < 7 ? 1 - tail / 7 : 0; put(x, ny - 1 - j, lit ? Math.min(1, (top < 1 ? 0.95 : 0.2 + 0.22 * rnd(x, j) + 0.2 * (j / h)) + run * 0.75 + glow * 0.22) : top < 1 ? 0.62 : (rnd(x, j) > 0.55 + top * 0.012 ? 0.1 + 0.1 * rnd(j, x) : 0.04) + (rnd(x + Math.floor(t * 1.6), j) > 0.985 ? 0.3 : 0), 0); }
      }
    }
  },
  // One seed on the left, clones on the right that share its blocks. Each clone writes a few of its own, is destroyed, and a new one takes its place.
  clones: (put, nx, ny, t) => {
    const m = Math.min(29, Math.round(ny / 2)), sx = Math.round(nx * 0.16), cx = nx - 32, ys = [m - 25, m - 7, m + 11], L = 7.2;
    const box = (x, y, seen, own) => { for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) { const o = own ? own(c, r) : 0, a = Math.max(0, Math.min(1, seen * 1.6 - (c + r) * 0.07)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put(x + c * 5 + i, y + r * 4 + j, a * Math.max(o, 0.15 + 0.12 * rnd(c * 9 + i, r * 7 + j)), 0); } };
    box(sx, m - 7, ease(t / 0.8) * (1.1 + 0.12 * Math.sin(t * 1.3)));
    ys.forEach((y, k) => {
      const q = Math.max(0, t - k * 0.7), n = Math.floor(q / L), p = q - n * L, on = ease((p - 0.9) / 0.6) * (1 - ease((p - 6.3) / 0.6)), wire = Math.min(1, p / 1) * (p > 6.3 ? 1 - ease((p - 6.3) / 0.7) : 1), a = sx + 31, len = cx - 2 - a;
      for (let i = 0; i < len * Math.min(1, p / 0.9); i++) { const far = ((i / len - p * 0.55) % 0.34 + 0.34) % 0.34; put(a + i, Math.round(m - 1 + (y + 8 - m) * ease(i / len)), wire * (0.24 + 0.75 * Math.max(0, 1 - (0.34 - far) * 9)), 0); }
      box(cx, y, on, (c, r) => { const id = rnd(c * 5 + n * 31 + k * 7, r * 3 + n); if (id < 0.83) return 0; const s = 1.7 + (id - 0.83) * 19; return p > s ? 0.72 + 0.28 * Math.max(0, 1 - (p - s) / 0.5) : 0; });
    });
  },
  // A gate: rows keep arriving from the left. Most pass, and the ones that aren't allowed are stopped and fall away.
  gate: (put, nx, ny, t) => {
    const gx = Math.round(nx * 0.56), L = 5.6;
    for (let y = 0; y < ny * ease(t / 0.9); y++) for (let i = 0; i < 2; i++) put(gx + i, y, y % 5 < 3 ? 0.42 + 0.2 * rnd(y, i) + (Math.abs((y - t * 14) % 40) < 2 ? 0.35 : 0) : 0.1, 0);
    for (let r = 0; r * 4 + 1 < ny; r++) {
      const sp = 0.75 + rnd(r, 2) * 0.6;
      for (let k = 0; k < 3; k++) {
        const q = Math.max(0, t * sp + rnd(r, k + 4) * L - k * L / 3), n = Math.floor(q / L), p = q / L - n, w = 4 + Math.floor(rnd(r * 3 + k, n) * 9), bad = rnd(r + 11 * k, n + 3) > 0.8, hit = 0.56; if (t < 0.4) continue;
        const stop = bad && p * 1.25 > hit - w / nx, u = stop ? hit - w / nx : p * 1.25, fall = stop ? Math.max(0, p * 1.25 - hit + w / nx) : 0, x = Math.round(u * nx), y = r * 4 + Math.round(fall * fall * ny * 2.2), a = Math.min(1, t - 0.4) * (stop ? Math.max(0, 1 - fall * 3) : u > hit ? 0.85 : 0.34 + 0.3 * u);
        for (let i = 0; i < w; i++) for (let j = 0; j < 2; j++) put(x + i, y + j, a * (0.7 + 0.3 * rnd(i + n, j)), stop ? 1 : 0);
      }
    }
  },
  // An index: every lookup goes from the root down to one row.
  tree: (put, nx, ny, t) => {
    const LV = 4, K = 4, gap = Math.max(8, Math.floor(ny / (LV + 0.4))), leaf = Math.max(2, Math.floor((nx - 6) / K ** (LV - 1))), XY = (l, i) => [Math.round(nx - 3 - leaf * K ** (LV - 1) + (i + 0.5) * leaf * K ** (LV - 1 - l)), 3 + l * gap], half = (l) => [9, 6, 3, 0][l];
    const cell = (l, i, v) => { const [x, y] = XY(l, i), h = half(l); for (let a = -h; a <= h + (l === 3 ? leaf - 2 : 0); a++) for (let b = 0; b < (l === 3 ? 6 : 4); b++) if (l === 3 || (a + h) % 5 !== 4) put(x + a, y + b, v * (0.75 + 0.25 * rnd(x + a, b)), 0); };
    const edge = (l, i, v, upto = 1) => { const [x0, y0] = XY(l - 1, Math.floor(i / K)), [x1, y1] = XY(l, i), n = Math.max(Math.abs(x1 - x0), y1 - y0 - 4); for (let s = 0; s < n * upto; s++) put(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + 4 + (y1 - y0 - 4) * s / n), v, 0); };
    for (let l = 0; l < LV; l++) for (let i = 0; i < K ** l; i++) { const a = ease((t - l * 0.3 - (i / K ** l) * 0.4) / 0.6); if (l && l < 3) edge(l, i, 0.13 * a); cell(l, i, (l === 3 ? 0.1 + 0.12 * rnd(i, 3) : 0.26) * a); }
    const E = 0.62; for (let n = Math.max(0, Math.floor((t - 1.4) / E) - 5); n <= (t - 1.4) / E; n++) { const age = t - 1.4 - n * E, to = Math.floor(rnd(n, 8) * K ** (LV - 1)); for (let l = 0; l < LV; l++) { const i = Math.floor(to / K ** (LV - 1 - l)), p = (age - l * 0.22) / 0.22, v = Math.max(0, 1 - Math.max(0, age - 0.9) / 1.6); if (p < 0) break; if (l) edge(l, i, 0.85 * v, Math.min(1, p)); if (p >= (l ? 0.9 : 0)) cell(l, i, v); } }
  },
  // The name at the foot of every page. Transactions run through its cells: each writes a row, then commits in a flash or rolls back.
  word: {
    setup(nx, ny) {
      const k = document.createElement("canvas"); k.width = nx; k.height = ny; const g = k.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#ffffff"; g.textAlign = "center"; let f = ny * 1.24; do { g.font = `600 ${f}px Inter, sans-serif`; f *= 0.97; } while (g.measureText("TynBase").width > nx * 0.985); g.fillText("TynBase", nx / 2, ny * 0.76);
      const d = g.getImageData(0, 0, nx, ny).data, base = new Float32Array(nx * ny), runs = [];
      for (let y = 0; y < ny; y++) { let from = -1; for (let x = 0; x <= nx; x++) { const a = x < nx ? d[(y * nx + x) * 4 + 3] / 255 : 0; if (a >= 0.4) { const r = rnd(x, y); base[y * nx + x] = a * (0.14 + 0.42 * r * r + 0.24 * (1 - y / ny)); if (from < 0) from = x; } else if (from >= 0) { if (x - from > 3) runs.push([from, x, y]); from = -1; } } }
      return { base, runs, tx: [], now: 0, last: 0, next: 1.3, n: 0, heat: new Float32Array(nx * ny), tone: new Uint8Array(nx * ny) };
    },
    draw(v, c, nx, ny, t, m, ptr) {
      c.fill(0); const dt = t < m.last || t > 90 ? 0 : Math.min(0.1, t - m.last); m.last = t; m.now += dt; const B = m.base, H = m.heat, sweep = ((m.now * 0.16) % 1.7) * nx;
      for (let i = 0; i < B.length; i++) {
        if (!B[i]) { v[i] = 0; continue; } const x = i % nx, in1 = t > 90 ? 1 : ease((t - x / nx * 1.3 - rnd(x, i) * 0.5) / 0.5), e = Math.abs(x - sweep);
        v[i] = in1 * B[i] * (e < 9 && t > 2 && t < 90 ? 1 + 0.7 * (1 - e / 9) : 1); if (H[i] > 0.02) { v[i] = Math.min(1, v[i] + H[i]); c[i] = m.tone[i]; H[i] = Math.max(0, H[i] - dt * 0.75); }
      }
      if (t > 90 || !m.runs.length) return;
      while (m.now > m.next) {
        m.next += 0.07 + rnd(m.n, 1) * 0.1; let r = m.runs[Math.floor(rnd(m.n, 2) * m.runs.length)];
        // Near the pointer, writes land under it.
        if (ptr && m.n % 2) { const near = m.runs.filter((q) => Math.abs(q[2] - ptr.y) < 5 && q[0] - 4 < ptr.x && q[1] + 4 > ptr.x); if (near.length) r = near[m.n % near.length]; }
        const w = Math.min(r[1] - r[0], 5 + Math.floor(rnd(m.n, 3) * nx * 0.12)), x = r[0] + Math.floor(rnd(m.n, 4) * (r[1] - r[0] - w)); m.tx.push({ x, w, y: r[2], h: ny > 50 ? 3 : 2, at: m.now, hold: 0.25 + rnd(m.n, 5) * 0.7, back: rnd(m.n, 6) > 0.86 }); m.n++;
      }
      m.tx = m.tx.filter((q) => {
        const a = m.now - q.at, write = 0.12 + q.w * 0.014, done = a > write + q.hold, tone = q.back && a > write + q.hold * 0.5 ? 1 : 0;
        const n = done ? (q.back ? Math.ceil(q.w * (1 - (a - write - q.hold) / 0.3)) : q.w) : Math.min(q.w, Math.ceil(q.w * a / write));
        for (let i = 0; i < n; i++) for (let j = 0; j < q.h; j++) {
          const p = (q.y + j) * nx + q.x + i; if (!B[p]) continue; if (done && !q.back) { H[p] = 0.95; m.tone[p] = 0; v[p] = 1; c[p] = 0; } else { const head = !done && i === n - 1 ? 1 : 0.62 + 0.14 * Math.sin(a * 16); if (head > v[p]) v[p] = head; c[p] = tone; }
        }
        return !done || (q.back && n > 0);
      });
    }, live: true,
  },
  bar: (put, nx, ny) => { for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { const e = Math.min(x, nx - x) / (nx * 0.17); if (e <= 1) put(x, y, (1 - e) * (0.45 + 0.55 * rnd(x >> 1, y)), rnd(x, 9) > 0.86 ? 2 : 0); } },
};

const io = new IntersectionObserver((es) => { for (const e of es) { const p = e.target.pix; p.seen = e.isIntersecting; p.kick(); } }, { rootMargin: "40px" });
for (const cv of $$("canvas[data-pixels]")) {
  const name = cv.dataset.pixels, pic = PICS[name], g = cv.getContext("2d"), off = document.createElement("canvas"), og = off.getContext("2d"), LAST = 3.6;
  let nx = 0, ny = 0, P = 6, v, c, img, px, mask, m = {}, raf = 0, last = 0, t = 0, ptr = null, W = 0;
  const p = cv.pix = { seen: false, kick: () => { cancelAnimationFrame(raf); raf = 0; if (!p.seen || !nx || document.hidden) return; if (calm || name === "bar") return paint(99); if (!going()) return paint(Math.max(t, 0.001)); last = 0; raf = requestAnimationFrame(loop); } };
  // The footer name gives way to the pointer: blocks near it are pushed aside and spring back.
  const bend = { on: [], x: null, y: null, vx: 0, vy: 0, busy: false };
  const push = (dt) => {
    const D = bend.D, R = Math.max(9, ny * 0.3), n = Math.max(1, Math.min(3, Math.round(dt / 0.011))), h = dt / n;
    if (ptr) {
      bend.vx = bend.x === null ? 0 : (ptr.x - bend.x) * 0.6 + bend.vx * 0.4; bend.vy = bend.y === null ? 0 : (ptr.y - bend.y) * 0.6 + bend.vy * 0.4; bend.x = ptr.x; bend.y = ptr.y;
      for (let y = Math.max(0, Math.floor(ptr.y - R)); y < Math.min(ny, ptr.y + R); y++) for (let x = Math.max(0, Math.floor(ptr.x - R)); x < Math.min(nx, ptr.x + R); x++) { const i = y * nx + x; if (m.base[i] && !D[nx * ny * 4 + i] && Math.hypot(x - ptr.x, y - ptr.y) < R) { D[nx * ny * 4 + i] = 1; bend.on.push(i); } }
    } else bend.x = bend.y = null;
    bend.on = bend.on.filter((i) => {
      const q = i * 4, x = i % nx, y = Math.floor(i / nx); let near = false;
      for (let s = 0; s < n; s++) {
        let ax = -D[q] * 150 - D[q + 2] * 13, ay = -D[q + 1] * 150 - D[q + 3] * 13;
        if (ptr) { const ex = x + D[q] * 0.35 - ptr.x, ey = y + D[q + 1] * 0.35 - ptr.y, e = Math.hypot(ex, ey) || 0.01; if (e < R) { near = true; const f = (1 - e / R) ** 1.6, k = f * R * 105 * (0.75 + 0.5 * rnd(x, y)); ax += ex / e * k + bend.vx * f * 60; ay += ey / e * k + bend.vy * f * 60; } }
        D[q + 2] += ax * h; D[q + 3] += ay * h; D[q] += D[q + 2] * h; D[q + 1] += D[q + 3] * h;
      }
      if (near || Math.abs(D[q]) + Math.abs(D[q + 1]) > 0.04 || Math.abs(D[q + 2]) + Math.abs(D[q + 3]) > 0.4) return true;
      D[q] = D[q + 1] = D[q + 2] = D[q + 3] = 0; D[nx * ny * 4 + i] = 0; return false;
    });
  };
  const going = () => t < LAST || (name !== "bar" && !document.documentElement.classList.contains("still"));
  const loop = (n) => { raf = 0; const gapMs = t < LAST || ptr || bend.on.length ? 14 : 40; if (!last) last = n; if (n - last >= gapMs) { const dt = Math.min(0.1, (n - last) / 1000); t += dt; last = n; if (bend.D) push(dt); paint(pic.live && t > 80 ? (t = LAST) : t); } if (p.seen && going() && !document.hidden) raf = requestAnimationFrame(loop); };
  const size = () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return; const root = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, d = Math.min(devicePixelRatio || 1, 2);
    P = Math.round((name === "bar" ? 5 : name === "word" ? (r.width < 700 ? 3 : 5) : 6) * root * d) / d; if (Math.abs(r.width - W) < 1 && cv.height === Math.round(r.height * d)) return; W = r.width;
    nx = Math.ceil(r.width / P); ny = Math.ceil(r.height / P); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); off.width = nx; off.height = ny;
    v = new Float32Array(nx * ny); c = new Uint8Array(nx * ny); img = og.createImageData(nx, ny); px = new Uint32Array(img.data.buffer); m = pic.setup ? pic.setup(nx, ny) : {}; if (name === "word" && !calm) { bend.D = new Float32Array(nx * ny * 5); bend.on = []; }
    const k = document.createElement("canvas"), q = Math.round(P * d); k.width = k.height = q; k.getContext("2d").fillRect(0, 0, q - Math.max(1, Math.round(q / 3)), q - Math.max(1, Math.round(q / 3))); mask = { fill: g.createPattern(k, "repeat"), q };
    p.kick();
  };
  const put = (x, y, a, k) => { if (x < 0 || y < 0 || x >= nx || y >= ny) return; const i = y * nx + x; if (a > v[i]) { v[i] = a; c[i] = k; } };
  const paint = (time) => {
    if (pic.draw) pic.draw(v, c, nx, ny, time, m, ptr); else { v.fill(0); c.fill(0); pic(put, nx, ny, time, cv, m); }
    const moved = bend.on.length ? bend.on.map((i) => { const a = v[i]; v[i] = 0; return a; }) : null;
    for (let i = 0; i < v.length; i++) px[i] = v[i] > 0.015 ? LUT[c[i]][Math.min(255, v[i] * 255) | 0] : 0;
    og.putImageData(img, 0, 0); g.globalCompositeOperation = "copy"; g.imageSmoothingEnabled = false; g.drawImage(off, 0, 0, nx * mask.q, ny * mask.q); g.globalCompositeOperation = "destination-in"; g.fillStyle = mask.fill; g.fillRect(0, 0, cv.width, cv.height);
    if (moved) {
      const D = bend.D, q = mask.q, b = q - Math.max(1, Math.round(q / 3)); g.globalCompositeOperation = "source-over";
      for (let k = 0; k < 3; k++) { g.fillStyle = TONES[k]; bend.on.forEach((i, n) => { if (c[i] !== k) return; const s = Math.hypot(D[i * 4], D[i * 4 + 1]); g.globalAlpha = Math.min(1, moved[n] + Math.min(0.5, s * 0.09)); g.fillRect((i % nx + D[i * 4]) * q, (Math.floor(i / nx) + D[i * 4 + 1]) * q, b, b); }); }
      g.globalAlpha = 1;
    }
  };
  if (pic.live && !calm) { const zone = cv.parentNode; zone.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); ptr = { x: (e.clientX - r.left) / P, y: (e.clientY - r.top) / P }; }, { passive: true }); for (const out of ["pointerleave", "pointercancel"]) zone.addEventListener(out, () => (ptr = null)); }
  (name === "word" ? document.fonts.load("600 40px Inter") : Promise.resolve()).then(() => { size(); io.observe(cv); let w = 0; addEventListener("resize", () => { clearTimeout(w); w = setTimeout(size, 120); }); addEventListener("tyn:view", size); addEventListener("tyn:still", p.kick); document.addEventListener("visibilitychange", p.kick); });
}
