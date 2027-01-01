import { measurements } from "./measurements.mjs";
import { DOC, esc, head } from "../site.mjs";
import { data } from "../content.mjs";
import { chip } from "./features.mjs";
import { NOISE } from "./figures.mjs";
import { heartbeat, methods } from "./arts.mjs";
const num = (n) => n.toLocaleString("en-US");
// Each bar is the share that passed, so a full bar means all of them.
export const counts = () => `<dl class="counts band" data-rolls>${data("research").counts.map((i) => `<div><dt>${esc(i.label)} <span>${esc(i.more)}</span></dt><dd><span class="money" data-roll>${num(i.n)}</span><i style="width:${(100 * i.n / i.of).toFixed(1)}%" aria-hidden="true"></i></dd></div>`).join("")}</dl>`;
export const records = () => data("research").evidence.map((e) => ({ ...e, url: e.tree ? DOC.replace("/blob/", "/tree/") + e.path : DOC + e.path }));
export const csv = () => {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  return ["id,claim,kind,topic,source,url,supports,limitations", ...records().map((e) => [e.id, e.claim, e.kind, e.topic, e.source, e.url, e.supports, e.limits].map(q).join(","))].join("\n") + "\n";
};
const KINDS = [["TynBase test result", "We ran it. The result covers only what was tested."], ["First figure", "Measured once, and recorded as inconclusive."], ["Design record", "Written down in the project, not measured."], ["Open question", "Not answered yet."]];
export const research = () => {
  const r = { ...data("research"), evidence: records() }, uniq = (k) => [...new Set(r.evidence.map((e) => e[k]))].sort();
  const kind = (k) => `<span class="kind ${k.toLowerCase().replace(/ /g, "-")}">${esc(k)}</span>`;
  const ev = r.evidence.map((e, i) => `<li data-topic="${esc(e.topic)}" data-kind="${esc(e.kind)}"><details id="${e.id.toLowerCase()}" name="evidence"${i ? "" : " open"}><summary><span class="mono">${e.id}</span><h3>${esc(e.claim)}</h3><span class="tp">${esc(e.topic)}</span>${kind(e.kind)}</summary>
        <dl><div><dt>Supports</dt><dd>${esc(e.supports)}</dd></div><div><dt>Limitations</dt><dd>${esc(e.limits)}</dd></div><div><dt>Source</dt><dd><a href="${e.url}">${esc(e.source)}</a></dd></div></dl></details></li>`).join("\n      ");
  const opt = (v) => `<option>${esc(v)}</option>`;
  return {
    title: "Test results and evidence | TynBase",
    description: "What was tested on TynBase, on which machine, and what came out: correctness results, first figures and open questions.",
    body: `<section class="hero lite"><canvas data-pixels="scan" aria-hidden="true"></canvas><div class="wrap">
  <div class="say"><p class="tag">Results</p><h1>What was tested, and what came out.</h1>
    <p class="lead">The January record covers seed preparation, branch startup, reduction and a missed delay. The December charts below preserve the original test scope. The capture comparison remains open.</p>
    <div class="acts"><a class="btn main" href="#measurements">January measurements</a><a class="btn" href="#evidence">December evidence</a><a class="btn" href="${DOC}docs/results.md">December report</a></div></div>
  ${counts()}
  <p class="small dim">The first two ran on 30 December 2026, on ZFS 2.4.5 with 8 vCPU and 16 GB. The others ran on 29 December, on 4 vCPU without ZFS. A full bar means that all of them passed. The 22 not counted are 17 about speed, two not judged, two not run and one not due yet.</p>
</div></section>
${measurements()}
<section class="sec wrap" id="evidence" aria-labelledby="ev-h">
  ${head("Evidence library", "ev-h", "December 2026 evidence.", `These ${r.evidence.length} records come from the project’s own documentation. Each kind is marked, so an open question never reads like a result.`)}
  <div class="app db"><form class="finder" id="finder" role="search" hidden>
    <label for="find-q"><span class="sr">Search</span><input id="find-q" type="search" placeholder="Search claims, sources and limits" autocomplete="off"></label>
    <label for="find-topic"><span class="sr">Topic</span><select id="find-topic"><option value="">All topics</option>${uniq("topic").map(opt).join("")}</select></label>
    <label for="find-kind"><span class="sr">Kind</span><select id="find-kind"><option value="">All kinds</option>${uniq("kind").map(opt).join("")}</select></label>
    <button class="bt" type="reset">Clear</button>
  </form>
  <div class="cols4" aria-hidden="true"><span>id</span><span>claim</span><span>topic</span><span>kind</span></div>
  <ul class="library" id="library">
      ${ev}
  </ul>
  <p class="nohit" id="nohit" hidden>No record matches. Try a shorter word or clear the filters.</p>
  <div class="dbfoot"><p role="status" id="find-said"></p><a href="{{root}}research/evidence.csv" download>Download this index as CSV</a></div></div>
  <dl class="kinds2 wide">${KINDS.map(([k, t]) => `<div><dt>${kind(k)}</dt><dd>${t}</dd></div>`).join("")}</dl>
</section>
<section class="sec wrap" id="methods" aria-labelledby="me-h">
  ${head("Write capture", "me-h", "Four ways to record a write, compared on ZFS.", "TynBase reads the log today. Three ledgers, written by triggers, recorded the same fifteen cases.")}
  <div class="half mth">${methods()}<ul class="skipit one">${[["Matching fixture verdicts", "All four give the planned answer in every case. Six cases pass and nine fail."], ["The summary ledger has a limit", "It refuses a statement that changes one row more than once, with error 21000. The application’s statement then fails."], ["A plain trigger was tried too", "One that forbids the write allows K01 and blocks K02 to K05."], ["Cost isn’t measured", "So no method is chosen yet."], ["Two products weren’t run", "The source of pg_rowbranch 0.1.2 isn’t verified, and the pinned Chronos DB 0.9.5 couldn’t be verified. Nothing is claimed against either."]].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join("")}</ul></div>
</section>
<section class="sec wrap" id="noise" aria-labelledby="no-h">
  ${head("Open question", "no-h", "Why the December baseline stayed open.", "Two sides of the same build were timed in ten pairs of 300 seconds per side. The intervals were too wide.")}
  ${heartbeat(NOISE)}
</section>`,
  };
};
