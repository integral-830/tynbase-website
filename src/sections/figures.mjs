// The drawings and small product screens on the inner pages.
import { esc } from "../site.mjs";
import { branches, folding, known, ledgers, logbytes, records, signed } from "./arts.mjs";
export const verdict = (v) => `<span class="verdict ${v}">${v}</span>`;
export const frame = (cls, title, note, body, foot = "") => `<figure class="app viz ${cls}"><div class="hd"><b>${title}</b><span class="dim">${note}</span></div><div class="vbody">${body}</div>${foot ? `<figcaption>${foot}</figcaption>` : ""}</figure>`;
const cells = (n, own = []) => `<span class="blk" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${own.includes(i) ? ' class="own"' : ""}></i>`).join("")}</span>`;

// --- features: one drawing for each step, see arts.mjs ---
// How much two equal servers differ, on a scale that ends at the largest figure.
export const NOISE = [["Slowest 1% of commits (p99)", 74, 3], ["Mean commit", 17.9, 1], ["CPU per commit", 9.9, 1], ["Median commit", 2.3, 1]];
export const noise = () => frame("vlimits", "Two equal servers", "10 pairs of 300 s", `<ul class="gauges noise">${NOISE.map(([t, n, lim]) => `<li><p><b>${t}</b><span class="mono">±${n}%, limit ±${lim}%</span></p><span class="gauge" aria-hidden="true"><b style="width:${(n / 0.8).toFixed(1)}%"></b><i style="left:${(lim / 0.8).toFixed(1)}%"></i></span></li>`).join("")}</ul>`, "Uncertainty on 28 December 2026. The blue line is the limit. Every figure is past it, so there is no speed claim.");
export const LOG = [[16, 104, 152], [40, 152, 200], [100, 272, 320], [400, 875, 920], [1000, 2075, 2120]];
export const AREAS = { "known-answers": known, "run-records": records, "signed-seed": signed, branches, "log-capture": () => logbytes(LOG), "net-changes": folding, comparison: ledgers };
export { methods } from "./arts.mjs";

// --- architecture ---
export const storage = () => {
  const T = [["Trial A", [9]], ["Trial B", [9, 10, 16]], ["Trial C", [3, 9, 20, 21]]];
  return `<figure class="app viz store3"><div class="hd"><b>Blocks</b><fieldset class="seg"><legend class="sr">Show blocks</legend><label><input type="radio" name="blk" id="blk-disk" checked><span>On disk</span></label><label><input type="radio" name="blk" id="blk-seen"><span>What a trial sees</span></label></fieldset></div>
  <div class="s3"><div class="seedb"><h3>Seed</h3>${cells(24)}<p>Read-only. Can be used again.</p></div><div class="branches" aria-hidden="true"><i></i><i></i><i></i></div>
  <ul>${T.map(([t, o]) => `<li><h3>${t}</h3>${cells(24, o)}<p><b>${o.length} ${o.length === 1 ? "block" : "blocks"} of its own</b>Own process, own login</p></li>`).join("")}</ul>
  <dl class="sizes"><div><dt>Four full copies</dt><dd><span class="mono">96</span><i style="--n:96"></i></dd></div><div><dt>One seed, three clones</dt><dd><span class="mono">32</span><i style="--n:32" class="g"></i></dd></div></dl></div>
  <figcaption><span class="lg shared">shared with the seed</span><span class="lg own">written by the trial</span><span>Illustration, counted in the blocks shown here</span></figcaption></figure>`;
};
export const hosts = () => `<figure class="app viz parts"><div class="pg">
  <div class="pbox agent"><p class="mono">load host</p><h3>Checker and harness</h3><p>Runs the acceptance script, the cases and the timing.</p></div>
  <div class="plink"><span>SQL, private network</span></div>
  <div class="phost"><p class="ph2"><b>Measured host</b><span>PostgreSQL 18.7, ZFS, its own data disk</span></p><div class="pt"><div class="pbox ok"><h3>Branches</h3><p>One clone and one PostgreSQL server per trial.</p><span class="trow" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div><div class="pbox"><h3>Seeds</h3><p>Read-only datasets, each with a signed manifest.</p></div><div class="pbox"><h3>Stock servers</h3><p>One or two, each as a service with its own CPU count.</p></div></div></div>
  <div class="plink"><span>records and samples</span></div>
  <div class="phost ctl"><p class="ph2"><b>Copied off</b><span>Before the hosts go</span></p><div class="pt"><div class="pbox key"><h3>Results</h3><p>Every run has its own folder, with a checksum for each file.</p></div><div class="pbox"><h3>Failed runs</h3><p>Kept as well, never replaced.</p></div></div></div>
</div><figcaption>The two machines of a measured run.</figcaption></figure>`;
