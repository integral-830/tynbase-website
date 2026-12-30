// Diagrams in journal posts. Only a post that has one loads this file, and each kind of diagram loads its own part.
import mermaid from "mermaid";
const G = "#7abdfc", T = "#ebeef2", D = "#aaafb9", L = "#656d7b", P = "#2b3445", mono = '"Geist Mono", monospace', body = 'Inter, system-ui, sans-serif';
mermaid.initialize({
  startOnLoad: false, securityLevel: "strict", theme: "base", fontFamily: body, fontSize: 15,
  flowchart: { curve: "basis", padding: 16, htmlLabels: true }, sequence: { mirrorActors: false }, gantt: { barHeight: 26, fontSize: 13 },
  themeVariables: {
    darkMode: true, background: "#1e2637", fontFamily: body, fontSize: "15px", primaryColor: P, primaryTextColor: T, primaryBorderColor: G, secondaryColor: "#132637", secondaryTextColor: T, secondaryBorderColor: "#3171a8", tertiaryColor: "#242d3e", tertiaryTextColor: T, tertiaryBorderColor: L,
    lineColor: D, textColor: T, mainBkg: P, nodeBorder: G, clusterBkg: "#242d3e", clusterBorder: L, titleColor: T, edgeLabelBackground: "#1e2637", nodeTextColor: T,
    actorBkg: P, actorBorder: G, actorTextColor: T, actorLineColor: L, signalColor: D, signalTextColor: T, labelBoxBkgColor: P, labelBoxBorderColor: L, labelTextColor: T, loopTextColor: T, noteBkgColor: "#2a2210", noteBorderColor: "#f2bd62", noteTextColor: "#ffe2ae", activationBkgColor: "#3171a8", activationBorderColor: G, sequenceNumberColor: "#090f1c",
    sectionBkgColor: "#242d3e", altSectionBkgColor: "#2b3445", sectionBkgColor2: "#242d3e", gridColor: "#454e5e", taskBkgColor: "#3171a8", taskBorderColor: G, taskTextColor: "#ffffff", taskTextLightColor: "#ffffff", taskTextOutsideColor: T, taskTextDarkColor: "#ffffff", activeTaskBkgColor: "#204f79", activeTaskBorderColor: G, doneTaskBkgColor: "#444d5d", doneTaskBorderColor: L, critBkgColor: "#7d2f22", critBorderColor: "#ff8e7a", todayLineColor: "#ff8e7a",
    pie1: G, pie2: "#ff8e7a", pie3: "#f2bd62", pie4: "#3171a8", pie5: "#aaafb9", pie6: "#204f79", pie7: "#e5eff8", pieTitleTextColor: T, pieSectionTextColor: "#090f1c", pieLegendTextColor: T, pieStrokeColor: "#1e2637", pieOuterStrokeColor: L, pieOpacity: "1",
    attributeBackgroundColorOdd: "#242d3e", attributeBackgroundColorEven: "#2b3445", rowOdd: "#242d3e", rowEven: "#2b3445", classText: T, labelColor: T, altBackground: "#242d3e",
    git0: "#ebeef2", git1: G, git2: "#ff8e7a", git3: "#f2bd62", git4: "#7fb8ff", gitBranchLabel0: "#090f1c", gitBranchLabel1: "#090f1c", gitBranchLabel2: "#090f1c", gitBranchLabel3: "#090f1c", commitLabelColor: T, commitLabelBackground: "#2b3445", tagLabelColor: "#090f1c", tagLabelBackground: G, tagLabelBorder: G,
    cScale0: "#132637", cScale1: "#3171a8", cScale2: "#3a1f1a", cScale3: "#2a2210", cScale4: "#333c4d", cScale5: "#204f79", cScaleLabel0: T, cScaleLabel1: "#ffffff", cScaleLabel2: T, cScaleLabel3: T, cScaleLabel4: T, cScaleLabel5: "#ffffff",
    xyChart: { backgroundColor: "#1e2637", titleColor: T, xAxisLabelColor: D, xAxisTitleColor: T, xAxisTickColor: L, xAxisLineColor: L, yAxisLabelColor: D, yAxisTitleColor: T, yAxisTickColor: L, yAxisLineColor: L, plotColorPalette: `${G},#ff8e7a,#f2bd62` },
    quadrant1Fill: "#132637", quadrant2Fill: "#2b3445", quadrant3Fill: "#242d3e", quadrant4Fill: "#2b3445", quadrantPointFill: G, quadrantPointTextFill: T, quadrantTitleFill: T, quadrant1TextFill: T, quadrant2TextFill: T, quadrant3TextFill: D, quadrant4TextFill: T,
  },
});
let n = 0, queue = document.fonts.ready;
const draw = async (box) => {
  const fig = box.closest(".diagram"), src = fig.querySelector("code").textContent;
  try { const { svg } = await mermaid.render(`dg${++n}`, src); box.innerHTML = svg; fig.classList.add("drawn"); const el = box.firstElementChild, w = el.viewBox?.baseVal?.width; if (w) { el.style.minWidth = Math.min(w, 600) / 16 + "rem"; box.tabIndex = 0; } }
  catch { document.getElementById(`ddg${n}`)?.remove(); fig.querySelector("details").open = true; }
};
// A diagram is drawn shortly before it is reached, one at a time.
const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); queue = queue.then(() => draw(e.target)); } }, { rootMargin: "700px" });
for (const b of document.querySelectorAll("[data-diagram]")) io.observe(b);
