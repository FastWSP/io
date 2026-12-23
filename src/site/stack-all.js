// All the algorithms on one map of how they stack (/algorithms/stack/, drawn at build by tools/pages.mjs). The stylesheet
// lights a box's chain, all it rests on and all resting on it, while the box is pointed at or has focus; this says what
// the box is, finds boxes by code or name, and takes the reader to one: Enter goes to the next found, and a link to a
// box's id (/algorithms/stack/#rank-pagerank) opens the map on it.
import { pointed } from "./pointed.js";

const fig = document.querySelector(".sa-fig");
if (fig) {
  const svg = fig.querySelector("svg"), say = fig.querySelector(".sa-say"), rest = say.textContent;
  const find = document.querySelector(".sa-find"), q = find.querySelector("input"), hits = find.querySelector(".sa-hits");
  // the map is set no smaller than four fifths of its size, and scrolls where it must
  svg.style.minWidth = `${Math.round(0.8 * svg.viewBox.baseVal.width)}px`;
  const boxes = [...svg.querySelectorAll(".sx-node")];
  const nets = [...svg.querySelectorAll(".sx-net")].map((n) => ({ from: n.dataset.from.split(" "), to: n.dataset.to.split(" ") }));
  const title = (g) => g.querySelector("title").textContent;
  const nameOf = (g) => title(g).slice(g.dataset.code.length + 2).split(". ")[0];
  const tell = (g) => {
    const c = g.dataset.code, d = nets.filter((n) => n.from.includes(c)).flatMap((n) => n.to), u = nets.filter((n) => n.to.includes(c)).flatMap((n) => n.from);
    const name = nameOf(g).replace(/^./, (ch) => ch.toUpperCase()), level = (title(g).match(/level (\d+)/) || [])[1];
    return `${c}: ${name}. Level ${level}; it rests ${d.length ? `directly on ${d.join(", ")}` : "on no other algorithm"}, and ${u.length ? `${u.length} rest${u.length === 1 ? "s" : ""} on it directly` : "none rests on it"}.`;
  };
  const target = (e) => e.target.closest?.(".sx-node");
  pointed(svg, ".sx-node", (g) => { say.textContent = tell(g); });
  svg.addEventListener("pointerleave", () => { say.textContent = document.activeElement?.closest?.(".sa-svg .sx-node") ? tell(document.activeElement) : rest; });
  svg.addEventListener("focusin", (e) => { const g = target(e); if (g) say.textContent = tell(g); });
  svg.addEventListener("focusout", (e) => { if (!svg.contains(e.relatedTarget)) say.textContent = rest; });
  // to a box: into the middle of the map's own scroll and of the window, with focus, which lights its chain
  const go = (g) => {
    const sc = svg.parentElement, b = g.getBoundingClientRect(), r = sc.getBoundingClientRect();
    sc.scrollLeft += b.left + b.width / 2 - (r.left + r.width / 2);
    g.focus({ preventScroll: true });
    window.scrollBy({ top: b.top + b.height / 2 - innerHeight / 2 });
  };
  let found = [], at = -1;
  find.hidden = false;
  q.addEventListener("input", () => {
    const t = q.value.trim().toLowerCase();
    found = t ? boxes.filter((g) => g.dataset.code.toLowerCase().includes(t) || nameOf(g).toLowerCase().includes(t)) : [];
    at = -1;
    for (const g of boxes) g.classList.toggle("found", found.includes(g));
    hits.textContent = !t ? "" : found.length ? `${found.length} found: Enter goes to ${found.length === 1 ? "it" : "each in turn"}` : "none found";
  });
  q.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !found.length) return;
    e.preventDefault();
    at = (at + 1) % found.length;
    go(found[at]);
    hits.textContent = `${at + 1} of ${found.length}: ${found[at].dataset.code}${found.length > 1 ? ". Escape comes back here, and Enter goes to the next" : ". Escape comes back here"}`;
  });
  // from a box back to the finding, by Escape; Enter on a box opens it, as a link does
  svg.addEventListener("keydown", (e) => { if (e.key === "Escape" && found.length) { e.preventDefault(); q.focus(); } });
  const asked = location.hash && boxes.find((g) => g.id === decodeURIComponent(location.hash.slice(1)));
  if (asked) requestAnimationFrame(() => go(asked));
}
