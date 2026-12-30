// Addresses, icons, menus and other parts that every page shares.
export const GH = "https://github.com/integral-830/tynbase";
// The documentation is on a branch, not on main yet, so every link to it names the exact revision it was read at.
export const REV = "c83987647a58e3911f46426564816456996f5d1d";
export const DOC = `${GH}/blob/${REV}/`;
export const MAIL = "mailto:andy.ayushverma@gmail.com?subject=TynBase%20funding";
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const LOGO = `<svg viewBox="4 4 56 56" aria-hidden="true"><path fill="#ffffff" d="M5 5h25.750v54H17V20.500H5zM33.250 5H59v15.500H33.250zM33.250 43.500H47V59H33.250z"/><path fill="#7abdfc" d="M43 24.500h16v15H43z"/></svg>`;
export const CAT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 .2a8 8 0 0 0-2.500 15.600c.4.1.5-.2.5-.4v-1.500c-2.200.5-2.700-1-2.700-1-.4-.9-.9-1.200-.9-1.200-.7-.5.1-.5.1-.5.8.1 1.200.8 1.200.8.7 1.300 1.900.9 2.300.7.1-.5.3-.9.5-1.100-1.800-.2-3.600-.9-3.600-4 0-.9.3-1.600.8-2.100-.1-.2-.4-1 .1-2.100 0 0 .7-.2 2.200.8a7.500 7.500 0 0 1 4 0c1.500-1 2.200-.8 2.200-.8.4 1.100.2 1.900.1 2.100.5.6.8 1.300.8 2.100 0 3.100-1.900 3.700-3.700 3.900.3.3.6.8.6 1.500v2.200c0 .2.1.5.6.4A8 8 0 0 0 8 .2z"/></svg>';

// The numbered heading that opens most sections. The number itself is drawn by the stylesheet.
export const head = (tag, id, strong, rest = "") => `<div class="head"><p class="tag">${tag}</p><h2 id="${id}">${strong}${rest ? ` <span>${rest}</span>` : ""}</h2></div>`;


// --- header: three menus, two links, search, and one small picture per menu ---
export const ico = (d) => `<svg class="ni" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="${d}"/></svg>`;
export const I = {
  report: "M2.5 3.5h15v13h-15zM2.5 7.500h15M7.500 7.500v9M10.500 12l1.800 1.800 3-3.300", branch: "M5 6.500v7M5 6.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 17.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 8.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 8.500c0 4-6 2.500-9 5.500",
  batch: "M3 3h4v4H3zM8 3h4v4H8zM13 3h4v4h-4zM3 8h4v4H3zM8 8h4v4H8zM13 8h4v4h-4zM3 13h4v4H3zM8 13h4v4H8z", break: "M2.500 10h4l2-5 3 10 2-5h4", list: "M3 5h2M8 5h9M3 10h2M8 10h9M3 15h2M8 15h9",
  layers: "m10 2.500 7.500 4-7.500 4-7.500-4zM2.500 10l7.500 4 7.500-4M2.500 13.500l7.500 4 7.500-4", road: "M3 17V9M7.500 17V6.500M12 17v-5M16.500 17V3", code: "m7 6-4 4 4 4M13 6l4 4-4 4M11 4 9 16", cases: "M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11.500 14l2 2 3.500-4",
  search: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12zM13.500 13.500 17.500 17.500", scale: "M10 3v14M5 17h10M4 6h12M4 6l-2 5h4zM16 6l-2 5h4z", book: "M3 4c3-1 5-1 7 .800V17c-2-1.800-4-1.800-7-.800zM17 4c-3-1-5-1-7 .800V17c2-1.800 4-1.800 7-.800z", heart: "M10 16.500 3.500 10a4 4 0 0 1 6.500-4.600A4 4 0 0 1 16.500 10z",
};
const cellsArt = (n, lit) => `<svg viewBox="0 0 ${17 * 14} ${Math.ceil(n / 17) * 14}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<rect x="${i % 17 * 14}" y="${Math.floor(i / 17) * 14}" width="11" height="11" rx="1" fill="${lit(i)}"/>`).join("")}</svg>`;
export const MENUS = [
  { key: "product", name: "Product", href: "features/", art: ["#example-report", "Replay a known case", "The final rows look right. The run still fails.", `<svg viewBox="0 0 238 84" aria-hidden="true" fill="none"><path d="M6 24h226M6 60h226" stroke="#4c5565" stroke-width="2"/>${[[40, 24], [82, 24], [40, 60], [82, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7abdfc"/>`).join("")}<circle cx="124" cy="60" r="5" fill="#ff8e7a"/><circle cx="150" cy="60" r="5" fill="#ff8e7a"/><rect x="186" y="13" width="46" height="22" rx="3" fill="#122639"/><rect x="186" y="49" width="46" height="22" rx="3" fill="#351813"/><path d="m200 24 6 5 11-11" stroke="#7abdfc" stroke-width="2.500"/><path d="m203 54 12 12m0-12-12 12" stroke="#ff8e7a" stroke-width="2.500"/></svg>`],
    cols: [["See it work", [["guide/#try", "code", "Try it yourself", "The commands for the twenty cases"], ["#example-report", "report", "Example report", "Replay 20 public test cases"], ["#timeline", "branch", "Branch timeline", "From a signed seed to a verdict"], ["#failures", "break", "When something breaks", "What each failure does to a verdict"]]], ["What it does", [["guide/", "scale", "Should you use it?", "Fit, comparison and compatibility"], ["features/", "list", "Features", "Seven steps, each with its status"], ["#how-it-works", "layers", "How it works", "Seed, branch, log, verdict"], ["#limits", "break", "Limits", "What isn’t shown yet"]]]] },
  { key: "engineering", name: "Engineering", href: "architecture/", art: ["features/#steps", "Seven steps", "What ran, and what is still due.", cellsArt(51, (i) => i < 14 ? "#7abdfc" : i < 44 ? "#3171a8" : "#444d5d")],
    cols: [["How it’s built", [["architecture/", "layers", "Architecture", "Seeds, clones and the log"], ["architecture/#correctness", "scale", "Verdict rules", "PASS, FAIL and six reasons for UNKNOWN"], ["architecture/#hosts", "code", "Hosts", "The two machines of a measured run"]]], ["What exists today", [["#known-cases", "cases", "Status", "What passes and what is open"], [GH, "code", "Source code", "Apache 2.0, on GitHub"], [`${GH}/tree/main/fixtures/kcases`, "list", "Known cases", "Expected answers, written first"]]]] },
  { key: "evidence", name: "Evidence", href: "research/", art: ["research/#evidence", "What we know, and how far", "Each claim with its source and limits.", cellsArt(51, (i) => [4, 9, 10, 21, 22, 23, 27, 35, 38, 39, 40, 47].includes(i) ? "#3171a8" : "#374050")],
    cols: [["Results", [["research/", "report", "Test results", "What ran, and what came out"], ["research/#evidence", "search", "Evidence library", "Every claim, with its limits"]]], ["Writing", [["blog/", "book", "Build Journal", "Setbacks included"], [`${DOC}docs/README.md`, "list", "Documentation", "Tests, seeds and hosts"]]]] },
];

// The last thing on a page: where a reader goes next.
export const NEXT = {
  guide: [["features/", "Features and progress", "What each step does, and how far it is."], ["architecture/", "Architecture", "How a change becomes a verdict, part by part."]],
  features: [["architecture/", "Architecture", "How a change becomes a verdict, part by part."], ["#example-report", "Example report", "Replay 20 public cases, write by write."]],
  architecture: [["research/", "Results", "What was tested, with its limits."], ["features/#steps", "Every step", "What ran, and what is still due."]],
  research: [["blog/", "Build Journal", "Decisions and setbacks, as they happen."], ["architecture/", "Architecture", "How it works, part by part."]],
  blog: [["research/", "Results", "Every test result, and where it stops."], ["features/", "Features and progress", "What each step does, and how far it is."]],
};

// The marks at the edge of the window: one group for each section of a page, which fills while it is read. src/client/edge.js fits them to the length of each section.
export const edge = (list, label = "On this page") => `<nav class="wayside" aria-label="${label}">${list.map(([id, t]) => `<a href="#${id}"><span>${t}</span><i aria-hidden="true"><u></u><u></u><u></u></i></a>`).join("")}</nav>`;
