import { readFileSync } from "node:fs";
import { posts } from "../content.mjs";
import { GH } from "../site.mjs";
const revision = "2cd3af8f4341df36f350d231af02675c2afcb000";
const code = GH + "/blob/" + revision + "/";
const csv = name => `<a href="{{root}}research/${name}.csv" download>Download ${name} CSV</a>`;

function starts() {
  const values = readFileSync("public/research/branch.csv","utf8").trim().split("\n").slice(1)
    .map(line => Number(line.split(",")[1])/1e6).sort((a,b)=>a-b);
  if (values.length !== 200 || values.some(v => !(v > 0))) throw Error("Incomplete branch series");
  const ms = rank => values[rank-1].toFixed(3);
  const axis = Math.ceil(Math.max(1500, ...values)/500)*500;
  const x = v => 12+576*v/axis;
  return `<figure>
    <svg viewBox="0 0 600 158" role="img" aria-labelledby="start-title start-desc">
      <title id="start-title">Branch startup time in milliseconds, sorted from fastest to slowest</title>
      <desc id="start-desc">Each dot is a start. The median is ${ms(100)} ms by nearest rank. Rank 190 took ${ms(190)} ms. The vertical line marks the 1,500 ms p95 limit.</desc>
      <path stroke="#ff8e7a" stroke-width="2" d="M${x(1500)} 5v116"/>
      ${values.map((v,i)=>`<circle cx="${x(v)}" cy="${119-i*.55}" r="2" fill="#7abdfc"/>`).join("")}
      <path d="M12 125h576" stroke="#8695ad"/>
      <g font-size="17" fill="currentColor"><text x="12" y="150">0</text><text x="300" y="150" text-anchor="middle">${axis/2} ms</text><text x="588" y="150" text-anchor="end">${axis} ms</text></g>
    </svg>
    <figcaption>Each dot is one start, fastest at the bottom. The vertical line is the p95 ceiling. We measured <strong>${ms(190)} ms</strong> at p95, with a rank interval of ${ms(183)} to ${ms(197)} ms.</figcaption></figure>`;
}

export const measurements = () => `<section class="sec wrap" id="measurements">
  <p class="tag">Research notebook · 1 January 2027</p><h2>What cleared a limit, and what missed?</h2>
  <div class="experiment">
  <p>We tested <a href="${GH}/commit/${revision}">revision 2cd3af8</a> with PostgreSQL 18.7 and ZFS 2.4.5. We asked whether individual operations fit their absolute budgets. We had no earlier accepted build for a relative comparison. The native reports remained inconclusive. The project accepted specific steps using separate correctness and measurement runs.</p>
  <p><strong>Decision after measurement.</strong> We originally reserved the AWS validation results for checking the setup. After seeing them, we counted the absolute seed and reducer results toward acceptance. Treat these as observations with a retrospective decision. No single combined run established all the claims below.</p>
  <h3>BM-12.b · Preparing a loaded seed</h3>
  <p>Across five builds of a 1 GiB orders heap (6,160,384 rows), the slowest preparation took 1.257 seconds against a 60-second ceiling. Preparation starts after loading and covers roles, replica identity, publication, slot and a clean stop. The full builds took roughly 33 seconds each. The test uses the maximum, with no confidence interval.</p>
  <details><summary>Method, host and seed samples</summary>
  <p>The seed and reducer runs used an AWS i7i.xlarge with 4 vCPU, 32 GiB RAM and approximately 937 GB local NVMe. For the <a href="${code}ci/accept_s002.py">seed procedure</a>, divide prepare_ns by a billion and take the maximum. Keep build_ns separate. ${csv("seed")}.</p></details>
  <h3>BM-04.a · From submission to a verified write</h3>
  <p>We started 200 individual branches on a GCP z3-highmem-8-highlssd with 8 vCPU, 64 GiB RAM and a 3,000 GiB local SSD. A separate n2-standard-4 load machine ran in the same zone. The endpoint includes making a verified control write. The absolute budget was 1,500 ms at p95.</p>
  ${starts()}
  <details><summary>Reproduce the ranks and examine the losing case</summary>
  <p>Sort client_ready_ns ascending. Use one-based ranks 183, 190 and 197 and divide by a million for milliseconds. See <a href="${code}ci/accept_s003.py">the runner’s ranks function</a>. ${csv("branch")}.</p>
  <p>For the narrower clone-to-ready phase, an 8 MB template copy took 39.2 ms at p95 versus 182.5 ms for the full seed branch. The template was faster in this test. The sizes differed and we lack an equal-size comparison. Neither phase time is the end-to-end number above. Branches used sync disabled. These results cannot establish durable production latency or concurrency.</p></details>
  <h3>BM-07.a and BM-07.b · Reducing a million distinct keys</h3>
  <p>The isolated reducer averaged 790,579 changes per second (95% interval 775,917–805,241), above the 200,000 floor. Mean incremental peak memory was 345,808,896 bytes (345,784,187–345,833,605), below the 402,653,184-byte ceiling. The memory measure excludes input residency. The integrated reader can refuse large inputs before reduction.</p>
  <details><summary>Reproduce both intervals from all four workloads</summary>
  <p>Group the <a href="${code}crates/tyn-core/examples/reducer_component.rs">component</a> samples by workload. The file contains ten runs each at 100, 10,000 and 1,000,000 distinct keys and a million changes to one key (repeat). Use only workload 1000000 for these limits. For changes_per_second and incremental_peak_bytes separately, take the mean plus or minus 2.26216 times the sample standard deviation divided by √10. These are two-sided Student t intervals with nine degrees of freedom. ${csv("reducer")}.</p></details>
  <h3>BM-00.b · A missed slowdown</h3>
  <p>The delay test required ten detections. Four succeeded and the fifth missed. We stopped there. ${posts(false).some(p=>p.slug==="when-a-delay-goes-missing") ? '<a href="{{root}}blog/when-a-delay-goes-missing/">Read the complete sequence and the earlier rejected tuning experiment</a>.' : ""} ${csv("delay")}.</p>
  <h3>What the project accepted</h3>
  <p>S000 and S004 were formally accepted for correctness only. S001 was accepted with the p99 repeatability miss, delay detection, side-by-side calibration and frozen baseline still open. S002, S003 and S005 were accepted with the limits above and the missing comparisons disclosed here. S004 log-size summaries lack the original samples needed for credit. S006 remains experimental. No capture method has won.</p>
  <p>The January correctness reconciliation is separate from the December record below. The original judge matched 79 checks and left 18 pending. Reviewing additional evidence across hosts resolved those 18 for a project count of 97 matches. There were also 19 unmeasured items, two excluded comparisons and one deferred check. We preserved the original judge output.</p>
  <details><summary>How to read status labels</summary><p>A planned test has a specification. Implemented means code exists. Experimental results explore a question. A rehearsal checks execution. Correctness verified means a fixture matched. Performance measured means samples exist. A pass or failure applies to a stated criterion. An inconclusive result leaves it unresolved. A conditional acceptance depends on stated conditions. Formal acceptance records a project decision with its scope and exceptions. A superseded result remains part of the history.</p></details>
  <p><a href="{{root}}blog/#series">Follow the engineering series</a> · <a href="{{root}}features/#steps">See outstanding checks by step</a></p></div>
</section>`;
