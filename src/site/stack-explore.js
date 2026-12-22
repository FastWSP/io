// The map of how an algorithm stacks, on its page, to move through: under it all it rests on, down to exact numbers;
// over it those that rest on it directly. A pointer or focus on a box says what it is (the stylesheet lights every path
// through it); a click, Enter or Space puts that algorithm in the middle, the boxes moving to their new places, and a bar
// says where the map is and leads to that algorithm's page or back. The build draws the same map first
// (tools/pages.mjs), with the same drawing (src/site/stack-layout.js), so the page shows it before this runs, and
// without it.
import { scaffold, markup, chainsOf, boxClass, boxInner, stackAround } from "./stack-layout.js";
import graph from "virtual:stack-graph";

const NS = "http://www.w3.org/2000/svg";
const by = Object.fromEntries(Object.entries(graph).map(([c, g]) => [c, { name: g.n, level: g.l, rests_on: g.r, band: g.b, cds: g.s, credit: g.k }]));
const { around, up, down } = stackAround(by);

function explorer(fig) {
  const home = fig.dataset.code, svg = fig.querySelector("svg"), bar = fig.querySelector(".sx-bar"), say = fig.querySelector(".sx-say"), more = fig.querySelector(".sx-more");
  let centre = home;
  const boxes = new Map();
  const name = (x) => by[x].name.replace(/^./, (ch) => ch.toUpperCase());
  const tell = (x) => {
    const n = up.get(x).length, r = down.get(x);
    return `${x}: ${name(x)}. Level ${by[x].level}; it rests ${r.length ? `directly on ${r.join(", ")}` : "on no other algorithm"}, and ${n ? `${n} rest${n === 1 ? "s" : ""} on it directly` : "none rests on it"}.`;
  };
  const named = (x) => { say.textContent = x ? tell(x) : say.dataset.rest; };
  const draw = (moved) => {
    const v = around(centre), s = scaffold(by, v.all, v.edges), H = s.H;
    const kind = (x) => (x === centre ? "self" : v.over.includes(x) ? "over" : "under");
    svg.setAttribute("viewBox", `0 0 ${s.W} ${H}`);
    svg.setAttribute("width", s.W); svg.setAttribute("height", H);
    svg.classList.toggle("wide", s.W > 520);
    // a map is set no smaller than four fifths of its size, and scrolls where it must
    svg.style.minWidth = `${Math.round(0.8 * s.W)}px`;
    const m = markup(by, v.all, s), ch = chainsOf(v.all, s);
    let back = svg.querySelector(".sx-back");
    if (!back) { back = document.createElementNS(NS, "g"); back.setAttribute("class", "sx-back"); svg.prepend(back); }
    back.innerHTML = m.back;
    more.hidden = !v.more;
    more.textContent = v.more ? `And ${v.more} more rest on it directly: every one is in the list ${centre === home ? "below" : "on its page"}.` : "";
    if (moved) for (const n of back.querySelectorAll(".sx-net")) n.classList.add("fresh");
    const keep = new Set(v.all);
    for (const [c, g] of boxes) if (!keep.has(c)) { g.remove(); boxes.delete(c); }
    for (const c of v.all) {
      const p = s.place.get(c);
      let g = boxes.get(c);
      if (!g) {
        g = document.createElementNS(NS, "g");
        g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.dataset.code = c;
        g.style.transform = `translate(${p.x}px, ${p.y}px)`;
        svg.append(g);
        boxes.set(c, g);
        if (moved) g.dataset.fresh = "";
      }
      const was = g.dataset.size, size = `${p.w} ${p.h}`;
      if (was !== size) { g.innerHTML = boxInner(by, c, p); g.dataset.size = size; }
      g.setAttribute("class", `${boxClass(c, p, ch, kind(c))}${g.dataset.fresh !== undefined ? " fresh" : ""}`);
      delete g.dataset.fresh;
      g.setAttribute("aria-label", `${c}, ${by[c].name}, level ${by[c].level}${c === centre ? ", in the middle" : ""}`);
      g.style.transform = `translate(${p.x}px, ${p.y}px)`;
    }
    // where the map scrolls, the box in the middle brought into view
    requestAnimationFrame(() => {
      const sc = svg.parentElement, k = svg.getBoundingClientRect().width / s.W, p = s.place.get(centre);
      if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, (p.x + p.w / 2) * k - sc.clientWidth / 2);
    });
    fig.dataset.centre = centre;
    say.dataset.rest = `${centre === home ? "This one" : centre}, in the middle, edged in colour: ${v.under.length ? `the ${v.under.length} it rests on below` : "nothing under it"}, ${v.over.length ? `${v.over.length + v.more} resting on it directly above` : "nothing resting on it"}. Point at a box to light its paths; choose one to move the map onto it.`;
    say.textContent = say.dataset.rest;
    bar.hidden = centre === home;
    if (centre !== home) {
      bar.querySelector(".sx-at").textContent = `${centre}: ${name(centre)}`;
      bar.querySelector(".sx-open").href = `/algorithms/${centre.toLowerCase()}/#stack`;
    }
  };
  const go = (c) => { if (!by[c] || c === centre) return; centre = c; draw(true); named(null); };
  svg.replaceChildren();
  draw(false);
  const target = (e) => e.target.closest?.(".sx-node");
  svg.addEventListener("pointerover", (e) => { const g = target(e); if (g) named(g.dataset.code); });
  svg.addEventListener("pointerleave", () => named(null));
  svg.addEventListener("focusin", (e) => { const g = target(e); if (g) named(g.dataset.code); });
  svg.addEventListener("focusout", (e) => { if (!svg.contains(e.relatedTarget)) named(null); });
  svg.addEventListener("click", (e) => { const g = target(e); if (g) go(g.dataset.code); });
  svg.addEventListener("keydown", (e) => {
    const g = target(e);
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); const c = g.dataset.code; go(c); boxes.get(c)?.focus(); }
  });
  bar.querySelector(".sx-home").addEventListener("click", () => { go(home); boxes.get(home)?.focus(); });
}

for (const fig of document.querySelectorAll("figure.sx[data-code]")) explorer(fig);
