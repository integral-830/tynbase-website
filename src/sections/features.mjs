import { DOC, esc, head, edge } from "../site.mjs";
import { data } from "../content.mjs";
import { AREAS } from "./figures.mjs";
// Every status word used in the documentation, and how its mark looks: done, partly done or not started.
export const STATES = { "Qualification open": "in-development", Accepted: "done", Passes: "done", "In use": "done", "Passes, two not run": "in-development", "First figures": "in-development", Open: "planned", "Not run": "planned" };
export const cls = (s) => STATES[s] ?? s.toLowerCase().replace(/ /g, "-");
export const chip = (s) => `<span class="chip ${cls(s)}">${esc(s)}</span>`;
const ARCH = { storage: "Seed and branches", capture: "Write capture", correctness: "Verdicts", tradeoffs: "Measurement" };
const SHORT = { "known-answers": "Known cases", "run-records": "Records", "signed-seed": "Seed", branches: "Branches", "log-capture": "Capture", "net-changes": "Net changes", comparison: "Comparison" };

// The progress table of docs/results.md.
export const progress = (S, root = "") => `<table class="stack progress"><caption class="sr">Progress of each step</caption><thead><tr><th scope="col">Step</th><th scope="col">What it adds</th><th scope="col">Correctness</th><th scope="col">Speed</th></tr></thead><tbody>${Object.entries(S).map(([id, s]) => `<tr><th scope="row"><a href="${root}#${id.toLowerCase()}">${id}</a></th><td data-l="What it adds">${esc(s.title)}</td><td data-l="Correctness"><span class="pst"><i class="st ${cls(s.status)}" aria-hidden="true"></i>${esc(s.correctness)}</span></td><td data-l="Speed">${esc(s.speed)}</td></tr>`).join("")}</tbody></table>`;

export const features = () => {
  const f = data("features"), { steps: S, updated } = data("steps"), low = (s) => s.toLowerCase(), all = Object.keys(S);
  const step = (s) => {
    const x = S[s], g = f.groups.find((q) => q.step === s), list = (t, l) => l.length ? `<p class="muted"><strong>${t}</strong></p><ul class="ran">${l.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "";
    return `<details class="step" id="${low(s)}"${s === "S000" ? " open" : ""}><summary><span class="mono">${s}</span><span class="what">${esc(x.title)}</span>${chip(x.status)}</summary>
        <div><p>${esc(x.text)}</p>${list("Ran", x.ran)}${list("Still due", x.due)}
        <p class="refs"><a class="plain" href="#${g.id}">${esc(g.title)}</a><a class="plain" href="{{root}}architecture/#${x.arch}">Architecture: ${ARCH[x.arch]}</a></p></div></details>`;
  };
  const item = (g) => (i, k) => `<details class="ft" name="${g.id}"${k ? "" : " open"}><summary><i class="st ${cls(i.status)}" aria-hidden="true"></i><h3>${esc(i.name)}</h3><span class="mono">${esc(i.status)}</span></summary>
          <div><p>${esc(i.text)}</p></div></details>`;
  const groups = f.groups.map((g, k) => `<section class="chap${k % 2 ? " flip" : ""}" id="${g.id}" aria-labelledby="${g.id}-h"><div class="wrap">
        <header><h2 id="${g.id}-h">${esc(g.title)}</h2><p>${esc(g.lead)}</p><p class="mini"><a href="#${low(g.step)}">${g.step}</a>${chip(S[g.step].status)}</p></header>
        <div class="chapgrid">${AREAS[g.id]()}
        <div class="fts">${g.items.map(item(g)).join("\n        ")}</div></div>
      </div></section>`).join("\n      ");
  return {
    title: "Features and progress | TynBase",
    description: "What TynBase does so far, step by step: known cases, run records, signed seeds, branches, log capture, net changes and the comparison with triggers, each with its test status.",
    body: `<section class="hero lite"><canvas data-pixels="steps" data-steps="${all.map((s) => cls(S[s].status) === "planned" ? "p" : "i").join("")}" aria-hidden="true"></canvas><div class="wrap">
  <div class="say"><p class="tag">Features and progress</p><h1>Seven steps, each with its real status.</h1>
    <p class="lead">TynBase is in early development and not ready for use. This page shows what each step adds, what was tested and what is still open.</p>
    <div class="acts"><a class="btn main" href="#steps">See every step</a><a class="btn" href="{{root}}research/#measurements">Scope and samples</a></div></div>
  <figure class="app board"><figcaption class="hd"><b>Progress</b><span class="dim">S000 to S006, ${updated}</span></figcaption>${progress(S)}</figure>
</div></section>
<div class="withnav">${edge([...f.groups.map((g) => [g.id, SHORT[g.id]]), ["steps", "All steps"]], "Steps on this page")}
      ${groups}
<section class="mint" aria-labelledby="val-h"><div class="wrap">
  <h2 class="say2" id="val-h">Written, tested and accepted are <mark>three different things.</mark> Here is what each one covers today.</h2>
  <ol class="stands">${f.stands.map((v) => `<li><h3>${esc(v.level)}</h3><p>${esc(v.text)}</p><p>${v.links.map(([t, u]) => `<a href="${u.replace("{{doc}}", DOC)}">${esc(t)}</a>`).join("<br>")}</p></li>`).join("")}</ol>
</div></section>
<section class="sec wrap" id="steps" aria-labelledby="road-h">
  ${head("Every step", "road-h", "What ran, and what is still due.", `Updated ${updated}. December observations are retained for context.`)}
  <div class="steplist">${all.map(step).join("\n      ")}</div>
</section>
</div>
<section class="end wrap" aria-labelledby="fc-h"><h2 id="fc-h">Run the checks<br>yourself.</h2><div class="row"><p class="dim">The commands, the exit codes and the format of the twenty cases are documented.</p><div class="acts"><a class="btn main" href="${DOC}docs/testing.md">Read how to test</a><a class="btn" href="{{root}}architecture/">Read the architecture</a></div></div></section>`,
  };
};
