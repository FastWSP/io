// The map of how an algorithm stacks, on its page, to move through: under it all it rests on, down to exact numbers;
// over it those that rest on it directly. A pointer or focus on a box lights every path through it and says what it is;
// a click, Enter or Space puts that algorithm in the middle, the boxes moving to their new places, and a bar says where
// the map is and leads to that algorithm's page or back. The build draws the same map first (tools/pages.mjs), so the
// page shows it before this runs, and without it.
import { BOX, layout, stackAround } from "./stack-layout.js";
import graph from "virtual:stack-graph";

const NS = "http://www.w3.org/2000/svg";
const node = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
const by = Object.fromEntries(Object.entries(graph).map(([c, g]) => [c, { name: g.n, level: g.l, rests_on: g.r }]));
const { around, up, down } = stackAround(by);

function explorer(fig) {
  const home = fig.dataset.code, svg = fig.querySelector("svg"), bar = fig.querySelector(".sx-bar"), say = fig.querySelector(".sx-say");
  let centre = home, boxes = new Map(), edges = [];
  const kind = (x, v) => (x === centre ? "self" : v.over.includes(x) ? "over" : "under");
  const name = (x) => by[x].name.replace(/^./, (ch) => ch.toUpperCase());
  const tell = (x) => {
    const n = up.get(x).length, r = down.get(x);
    return `${x}: ${name(x)}. Level ${by[x].level}; it rests ${r.length ? `directly on ${r.join(", ")}` : "on no other algorithm"}, and ${n ? `${n} rest${n === 1 ? "s" : ""} on it directly` : "none rests on it"}.`;
  };
  // the paths through x, in what is drawn: all it reaches down and all that reach it from above
  const lit = (x) => {
    const on = new Set([x]), go = (y, next) => { for (const z of next(y)) if (!on.has(z) && boxes.has(z)) { on.add(z); go(z, next); } };
    go(x, (y) => edges.filter(([a]) => a === y).map(([, b]) => b));
    go(x, (y) => edges.filter(([, b]) => b === y).map(([a]) => a));
    return on;
  };
  const light = (x) => {
    const on = x ? lit(x) : null;
    svg.classList.toggle("lighting", !!x);
    for (const [c, g] of boxes) g.classList.toggle("lit", !!on && on.has(c));
    for (const p of svg.querySelectorAll(".sx-edge")) p.classList.toggle("lit", !!on && on.has(p.dataset.a) && on.has(p.dataset.b));
    say.textContent = x ? tell(x) : say.dataset.rest;
  };
  const draw = (moved) => {
    const v = around(centre), L = layout(by, v.all, v.edges);
    edges = v.edges;
    svg.setAttribute("viewBox", `0 0 ${L.W} ${L.H + (v.more ? 22 : 0)}`);
    svg.setAttribute("width", L.W); svg.setAttribute("height", L.H + (v.more ? 22 : 0));
    svg.classList.toggle("wide", L.W > 520);
    // a large map is set no smaller than four fifths of its size, and scrolls
    svg.style.minWidth = L.W > 520 ? `${Math.round(Math.max(520, 0.8 * L.W))}px` : "";
    for (const t of svg.querySelectorAll(".sm-level, .sx-edge, .sx-more")) t.remove();
    const back = node("g", { class: "sx-back" });
    for (let k = L.top; k >= L.bottom; k--) if (L.rows[L.top - k].length) back.append(node("text", { class: "sm-level", x: 0, y: L.levelY(k) }, `level ${k}`));
    for (const [a, b] of v.edges) back.append(node("path", { class: `sx-edge${moved ? " fresh" : ""}`, d: L.path([a, b]), "data-a": a, "data-b": b }));
    if (v.more) back.append(node("text", { class: "sx-more", x: BOX.LW, y: L.H + 14 }, `and ${v.more} more rest on it directly: every one is in the list ${centre === home ? "below" : "on its page"}`));
    svg.querySelector(".sx-back")?.remove();
    svg.prepend(back);
    const keep = new Set(v.all);
    for (const [c, g] of boxes) if (!keep.has(c)) { g.remove(); boxes.delete(c); }
    for (const c of v.all) {
      const p = L.place.get(c);
      let g = boxes.get(c);
      if (!g) {
        g = node("g", { class: "sx-node", "data-code": c, tabindex: "0", role: "button" });
        g.append(node("rect", { x: 0, y: 0, width: p.w, height: BOX.NH, rx: 6 }), node("text", { x: p.w / 2, y: 16, "text-anchor": "middle" }, c));
        g.style.transform = `translate(${p.x}px, ${p.y}px)`;
        if (moved) g.classList.add("fresh");
        svg.append(g);
        boxes.set(c, g);
      }
      g.setAttribute("aria-label", `${c}, ${by[c].name}, level ${by[c].level}${c === centre ? ", in the middle" : ""}`);
      g.classList.remove("self", "over", "under"); g.classList.add(kind(c, v));
      g.style.transform = `translate(${p.x}px, ${p.y}px)`;
    }
    // where the map scrolls, the box in the middle brought into view
    requestAnimationFrame(() => {
      const sc = svg.parentElement, k = svg.getBoundingClientRect().width / L.W, p = L.place.get(centre);
      if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, (p.x + p.w / 2) * k - sc.clientWidth / 2);
    });
    fig.dataset.centre = centre;
    say.dataset.rest = `${centre === home ? "This one" : centre}, in the middle: ${v.under.length ? `the ${v.under.length} it rests on below` : "nothing under it"}, ${v.over.length ? `${v.over.length + v.more} resting on it directly above` : "nothing resting on it"}. Point at a box to light its paths; choose one to move the map onto it.`;
    say.textContent = say.dataset.rest;
    bar.hidden = centre === home;
    if (centre !== home) {
      bar.querySelector(".sx-at").textContent = `${centre}: ${name(centre)}`;
      bar.querySelector(".sx-open").href = `/algorithms/${centre.toLowerCase()}/#stack`;
    }
  };
  const go = (c) => { if (!by[c] || c === centre) return; centre = c; draw(true); light(null); };
  svg.replaceChildren();
  draw(false);
  const target = (e) => e.target.closest?.(".sx-node");
  svg.addEventListener("pointerover", (e) => { const g = target(e); if (g) light(g.dataset.code); });
  svg.addEventListener("pointerleave", () => light(null));
  svg.addEventListener("focusin", (e) => { const g = target(e); if (g) light(g.dataset.code); });
  svg.addEventListener("focusout", (e) => { if (!svg.contains(e.relatedTarget)) light(null); });
  svg.addEventListener("click", (e) => { const g = target(e); if (g) go(g.dataset.code); });
  svg.addEventListener("keydown", (e) => {
    const g = target(e);
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); const c = g.dataset.code; go(c); boxes.get(c)?.focus(); }
  });
  bar.querySelector(".sx-home").addEventListener("click", () => { go(home); boxes.get(home)?.focus(); });
}

for (const fig of document.querySelectorAll("figure.sx[data-code]")) explorer(fig);
