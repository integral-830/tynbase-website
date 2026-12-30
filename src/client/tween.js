// Shared by the build and the browser: the state of a drawn part at a time t. The build uses it for the finished picture, so every drawing is complete without the script.
// A part has flat lists of time and value: o opacity, x and y shift, s scale, w and h stretch, d how much of a line is drawn. "l" makes it move evenly.
export const at = (k, t, even) => {
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (t < k[i]) { const p = (t - k[i - 2]) / (k[i] - k[i - 2]); return k[i - 1] + (k[i + 1] - k[i - 1]) * (even ? p : p * p * (3 - 2 * p)); }
  return k[k.length - 1];
};
const n = (v) => Math.round(v * 1000) / 1000;
export const look = (k, t) => {
  const g = (p, d) => k[p] ? n(at(k[p], t, k.l)) : d;
  let s = "";
  if (k.o) s += `opacity:${g("o")};`;
  if (k.d) s += `stroke-dasharray:1 1.1;stroke-dashoffset:${n(1.03 - 1.03 * at(k.d, t, k.l))};`;
  if (k.x || k.y || k.s || k.w || k.h) s += `transform:translate(${g("x", 0)}px,${g("y", 0)}px)${k.s ? ` scale(${g("s")})` : k.w || k.h ? ` scale(${g("w", 1)},${g("h", 1)})` : ""};`;
  return s;
};
