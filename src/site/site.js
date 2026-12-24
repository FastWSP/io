// fastwsp.com's few behaviours: the light or dark switch, finding and ordering the algorithms, the playground that
// starts when it is in view, the tabs of an algorithm's page, WSPDS's table, copying code, and keys for moving between
// algorithms, and formulas set small enough to fit their place.
const $ =(s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// light or dark: the choice is stored, as the lab stores it
$("#theme")?.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("styk-theme", next); } catch (_) { /* a private window */ }
  for (const f of $$(".play-stage iframe")) f.contentWindow?.location.reload();
});

// the switcher beside each algorithm: find one by a name, a person, a code or a year; on a phone it starts folded
const sw = $(".sw");
if (sw) {
  if (matchMedia("(max-width: 920px)").matches) sw.open = false;
  const q = $(".sw-q", sw), n = $(".sw-n", sw), links = $$("li a", sw);
  // every word typed must be found, in any order: "porter 1980", "bm25", "kappa cohen"
  const find = () => {
    const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let k = 0;
    for (const a of links) { const hide = words.some((w) => !a.dataset.find.includes(w)); a.parentElement.hidden = hide; if (!hide) k++; }
    for (const g of $$(".sw-group", sw)) g.hidden = $$("li:not([hidden])", g).length === 0;
    n.textContent = !words.length ? "" : k ? `${k} of ${links.length}: Enter opens the first, the arrows move through them` : "No algorithm has all those words. Fewer words find more.";
  };
  const shown = () => links.filter((a) => !a.parentElement.hidden);
  // the design's side list finds through its own text too, nested a level deeper: src/site/lld-search.js; here it only
  // folds on a phone and holds the page read in view
  const own = !sw.closest(".lld-side");
  if (own) q?.addEventListener("input", find);
  if (own) q?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const a = shown()[0]; if (a) location.href = a.href; }
    else if (e.key === "ArrowDown") { e.preventDefault(); shown()[0]?.focus(); }
    else if (e.key === "Escape" && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ""; find(); }
  });
  // the arrows move through what the search left; up from the first goes back to the search
  if (own) sw.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || !e.target.matches("li a")) return;
    const s = shown(), i = s.indexOf(e.target);
    e.preventDefault();
    if (e.key === "ArrowUp" && i === 0) q?.focus(); else s[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
  });
  // the open algorithm in the middle of the switcher's own scroll, never the page's
  const cur = $('[aria-current="page"]', sw), box = sw.closest(".switcher");
  if (cur && box && box.scrollHeight > box.clientHeight) box.scrollTop += cur.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2;
}

// the index: find, filter by band, with a playground or with their people, and order
const groups = $("#groups");
if (groups) {
  const cards = $$(".acard", groups), flat = $("#flat"), levels = $("#levels"), releases = $("#releases"), count = $("#count"), q = $("#q"), sort = $("#sort");
  const bands = new Set();
  const flags = { play: false, people: false };
  // where the cards stand when they are grouped: by stratum as the page is built, by the level each stands at
  // (Parnas's), or by the release each arrived in; in each group in the index's order
  const homes = { stratum: groups, level: levels, release: releases };
  const apply = () => {
    const t = q.value.trim().toLowerCase();
    let n = 0;
    for (const c of cards) {
      const show = (!t || c.dataset.find.includes(t)) && (!bands.size || bands.has(c.dataset.band)) && (!flags.play || c.dataset.play === "1") && (!flags.people || c.dataset.year !== "9999");
      c.hidden = !show; if (show) n++;
    }
    const by = sort.value;
    if (Object.hasOwn(homes, by)) {
      const home = homes[by];
      for (const c of cards) home.querySelector(`.group[data-${by}="${c.dataset[by]}"] .cards`).append(c);
      for (const h of Object.values(homes)) h.hidden = h !== home;
      flat.hidden = true;
      for (const g of $$(".group", home)) g.hidden = $$(".acard:not([hidden])", g).length === 0;
    } else {
      const key = { year: (c) => +c.dataset.year, cds: (c) => -c.dataset.cds, name: (c) => c.querySelector(".acard-name").textContent }[by];
      const sorted = [...cards].sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
      flat.append(...sorted); for (const h of Object.values(homes)) h.hidden = true; flat.hidden = false;
    }
    count.textContent = n === cards.length ? `${n} algorithms` : `${n} of ${cards.length}`;
    const u = new URL(location.href);
    t ? u.searchParams.set("q", t) : u.searchParams.delete("q");
    by !== "stratum" ? u.searchParams.set("order", by) : u.searchParams.delete("order");
    history.replaceState(null, "", u);
  };
  for (const b of $$(".chip[data-band]")) b.addEventListener("click", () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); on ? bands.add(b.dataset.band) : bands.delete(b.dataset.band); apply(); });
  for (const [id, k] of [["only-play", "play"], ["only-people", "people"]]) { const b = $(`#${id}`); b.addEventListener("click", () => { flags[k] = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", flags[k]); apply(); }); }
  const asked = new URLSearchParams(location.search);
  q.value = asked.get("q") || "";
  if ([...sort.options].some((o) => o.value === asked.get("order"))) sort.value = asked.get("order");
  q.addEventListener("input", apply);
  sort.addEventListener("change", apply);
  apply();
  // a link to a level (/algorithms/?order=level#level-3) or to a release lands on it once its group is shown
  const asks = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (asks && (levels.contains(asks) || releases.contains(asks))) asks.scrollIntoView();
}

// the playground: the lab, embedded; it starts by itself once it is in view, or at a tap
for (const stage of $$(".play-stage[data-embed]")) {
  const start = () => {
    if (stage.classList.contains("on")) return;
    const f = document.createElement("iframe");
    f.src = stage.dataset.embed;
    f.title = stage.querySelector(".go-t")?.textContent || "playground";
    f.setAttribute("allow", "fullscreen");
    stage.append(f); stage.classList.add("on");
  };
  stage.querySelector(".play-go")?.addEventListener("click", start);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { threshold: 0.45 });
    io.observe(stage);
  }
}

// the site's header stays at the top of a wide window: what is held under it sits at its height (0 where it scrolls away)
const head = $(".site-head");
if (head) {
  const put = () => document.documentElement.style.setProperty("--head-h", getComputedStyle(head).position === "sticky" ? `${Math.floor(head.getBoundingClientRect().height)}px` : "0px");
  if ("ResizeObserver" in window) new ResizeObserver(put).observe(head);
  put();
}

// an algorithm's tabs: the one in view is marked. Where the bar is too narrow for them it scrolls sideways: a fade at
// an edge says there is more past it, and the marked one is brought into the bar as the page goes by
const tabs = $$(".algo-tabs a");
if (tabs.length) {
  const bar = tabs[0].parentElement;
  const edges = () => {
    const more = bar.scrollWidth - bar.clientWidth;
    bar.classList.toggle("more-l", more > 1 && bar.scrollLeft > 1);
    bar.classList.toggle("more-r", more > 1 && bar.scrollLeft < more - 1);
  };
  bar.addEventListener("scroll", edges, { passive: true });
  addEventListener("resize", edges);
  edges();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const show = (a) => {
    const left = a.offsetLeft, right = left + a.offsetWidth;
    if (left >= bar.scrollLeft + 24 && right <= bar.scrollLeft + bar.clientWidth - 24) return;
    bar.scrollTo({ left: left - (bar.clientWidth - a.offsetWidth) / 2, behavior: still.matches ? "auto" : "smooth" });
  };
  // the one in view: the last whose top has passed 60 px under the bar, or the last of all at the end of the page
  const secs = tabs.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  let was = null, due = false;
  const mark = () => {
    due = false;
    const line = bar.getBoundingClientRect().bottom + 60, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top < line) cur = s;
    if (end) cur = secs[secs.length - 1];
    if (!cur || cur === was) return;
    was = cur;
    for (const a of tabs) a.classList.toggle("on", a.getAttribute("href") === `#${cur.id}`);
    show(tabs.find((a) => a.classList.contains("on")));
  };
  addEventListener("scroll", () => { if (!due) { due = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
}

// the example's editor: three tabs, Python, JavaScript and Rust; and the same for each of the library's own examples in
// its docs. The language read last is remembered, so every page opens in it (or in the first it has, where this
// algorithm has none in that language), and choosing one turns every editor on the page to it; arrow keys move
// between tabs
const LANG_KEY = "fastwsp.lang";
const pick = (ed, lang, focus = false) => {
  for (const t of $$("[role=tab]", ed)) { const on = t.dataset.lang === lang; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); }
  for (const p of $$(".ed-panel", ed)) p.classList.toggle("on", p.dataset.lang === lang);
};
for (const ed of $$(".editor")) {
  ed.classList.add("live");
  const tabs = $$("[role=tab]", ed);
  let want = null; try { want = localStorage.getItem(LANG_KEY); } catch (_) {}
  const has = (l) => tabs.some((t) => t.dataset.lang === l && !t.classList.contains("none"));
  pick(ed, want && has(want) ? want : ed.dataset.first);
  for (const t of tabs) {
    t.addEventListener("click", () => {
      pick(ed, t.dataset.lang);
      if (t.classList.contains("none")) return;
      try { localStorage.setItem(LANG_KEY, t.dataset.lang); } catch (_) {}
      // the page's other editors, the library's examples in its docs among them, follow where they have it
      for (const other of $$(".editor")) if (other !== ed && $$("[role=tab]", other).some((o) => o.dataset.lang === t.dataset.lang && !o.classList.contains("none"))) pick(other, t.dataset.lang);
    });
    t.addEventListener("keydown", (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
      e.preventDefault(); const i = (tabs.indexOf(t) + k + tabs.length) % tabs.length; pick(ed, tabs[i].dataset.lang, true);
    });
  }
}

// code: a copy button in the bar above each program (the editor's tab row, copying the open tab) and each example in
// the docs; it sits outside the code, so it never covers a line or scrolls away with it
const copier = (bar, code) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "copy"; b.textContent = "copy";
  b.addEventListener("click", async () => { const c = code(); if (!c) return; try { await navigator.clipboard.writeText(c.textContent); b.textContent = "copied"; } catch (_) { b.textContent = "select it"; } setTimeout(() => (b.textContent = "copy"), 1400); });
  bar.append(b);
  return b;
};
// the line to credit the site by
for (const f of $$(".credit-line")) copier($("figcaption", f), () => $("code", f));
for (const ed of $$(".editor")) {
  const b = copier($(".ed-tabs", ed), () => $(".ed-panel.on .ed-code code", ed));
  const sync = () => { b.hidden = !$(".ed-panel.on .ed-code", ed); };
  for (const t of $$("[role=tab]", ed)) { t.addEventListener("click", sync); t.addEventListener("keydown", () => setTimeout(sync)); }
  sync();
}
for (const s of $$(".snip")) copier($(".snip-bar", s), () => $("pre code", s));

// WSPDS's table: find by name, code or stratum, filter by band, order by any column (a second tap reverses it)
const scores = $("#scores");
if (scores) {
  const body = $("tbody", scores), rows = $$("tr", body), wq = $("#wq"), count = $("#wcount");
  const on = new Set();
  const show = () => {
    const t = wq.value.trim().toLowerCase();
    let n = 0;
    for (const r of rows) { r.hidden = (!!t && !r.dataset.find.includes(t)) || (on.size > 0 && !on.has(r.dataset.band)); if (!r.hidden) n++; }
    count.textContent = n === rows.length ? `${n} algorithms` : `${n} of ${rows.length}`;
  };
  wq.addEventListener("input", show);
  for (const b of $$(".table-filters .chip[data-band]")) b.addEventListener("click", () => {
    const k = b.dataset.band; if (on.has(k)) on.delete(k); else on.add(k);
    b.setAttribute("aria-pressed", on.has(k)); show();
  });
  const key = { name: (r) => r.dataset.name, stratum: (r) => +r.dataset.stratum, band: (r) => +r.dataset.bandRank, cds: (r) => +r.dataset.cds, g: (r) => +r.dataset.g, k: (r) => +r.dataset.k, c: (r) => +r.dataset.c, s: (r) => +r.dataset.s };
  // names and strata start at the top of their order, scores at the highest; the same column again reverses it
  const first = { name: "ascending", stratum: "ascending", band: "ascending" };
  for (const th of $$("th[data-sort]", scores)) {
    th.tabIndex = 0;
    const sort = () => {
      const by = th.dataset.sort, start = first[by] || "descending";
      const now = th.getAttribute("aria-sort") === start ? (start === "ascending" ? "descending" : "ascending") : start;
      for (const h of $$("th[data-sort]", scores)) h.removeAttribute("aria-sort");
      th.setAttribute("aria-sort", now);
      const f = key[by], sign = now === "ascending" ? 1 : -1;
      rows.sort((a, b) => { const x = f(a), y = f(b); const d = typeof x === "string" ? x.localeCompare(y) : x - y; return sign * d || +b.dataset.cds - +a.dataset.cds; });
      body.append(...rows);
    };
    th.addEventListener("click", sort);
    th.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sort(); } });
  }
  show();
}

// keys: [ and ] for the previous and the next algorithm, / to find one
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
  if (e.key === "[" || e.key === "]") { const a = $(`.prevnext a[rel="${e.key === "[" ? "prev" : "next"}"]`); if (a) location.href = a.href; }
  if (e.key === "/") { const q = $(".sw-q") || $("#q"); if (q) { e.preventDefault(); if (q.closest("details")) q.closest("details").open = true; q.focus(); } }
});

// a formula, in an algorithm's typeset rule, on its card or in its docs: one wider than its place is set smaller until it
// fits, never below 0.7 of its size (0.6 on a card, the stylesheet's --fit-least; past that it scrolls); one that fits
// keeps its size. A box that is not showing measures nothing and is left alone. Measured again when the window or the
// fonts change, and when a box's own width changes, as when it shows. All the boxes are measured together, every size
// set back first and every new one set after, so that a page of hundreds lays out twice, not twice for each
const fit = (boxes) => {
  boxes = boxes.filter((box) => box.children.length && box.clientWidth);
  for (const box of boxes) for (const m of box.children) m.style.fontSize = "";
  const sized = boxes.map((box) => {
    // a long sum comes as several pieces that wrap as words do: they share one size, set by the widest
    const ms = [...box.children];
    // the room is inside the box's padding, which leaves space for a bar or bracket reaching past a line's start
    const cs = getComputedStyle(box), have = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    // what a piece holds may reach past the piece's own box (a text in a formula, in Chrome): the box's scrolling width
    // says how far it reaches
    const size = parseFloat(getComputedStyle(ms[0]).fontSize), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const need = Math.max(box.scrollWidth - pad, ...ms.map((m) => m.getBoundingClientRect().width));
    const least = parseFloat(cs.getPropertyValue("--fit-least")) || 0.7;
    return need > have ? [ms, Math.max(least * size, (size * have) / need - 0.5)] : null;
  });
  for (const x of sized) if (x) for (const m of x[0]) m.style.fontSize = `${x[1]}px`;
};
const rules = $$(".f-m, .tex");
if (rules.length) {
  // fitted in the next frame's turn (the same frame, for a change of the window's size), outside the observer's own
  // turn, so that a box set smaller is never measured twice in one
  const wide = new WeakMap(), due = new Set();
  let queued = false;
  const later = (boxes) => {
    for (const box of boxes) due.add(box);
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; const now = [...due]; due.clear(); fit(now); }); }
  };
  const watch = new ResizeObserver((seen) => {
    later(seen.filter((e) => { const w = Math.round(e.contentRect.width), was = wide.get(e.target); wide.set(e.target, w); return was !== w; }).map((e) => e.target));
  });
  fit(rules);
  for (const box of rules) watch.observe(box);
  addEventListener("resize", () => later(rules));
  document.fonts.ready.then(() => later(rules));
}

// an algorithm's card shows its rule a line at a time, ‹ and › stepping through the rest: every line is in the page,
// the first one showing. Stepping, every line is laid out in the same place and all but one are invisible, so each is
// fitted to the card before it shows and the card keeps its height
for (const rule of $$(".ac-rule")) {
  const lines = [...rule.querySelectorAll(".ac-lines > li")], step = rule.querySelector(".ac-step");
  if (!step || lines.length < 2) continue;
  const at = step.querySelector(".ac-at");
  let i = 0;
  const show = (j) => {
    i = (j + lines.length) % lines.length;
    lines.forEach((li, k) => { li.hidden = false; li.classList.toggle("off", k !== i); });
    at.textContent = `${i + 1} of ${lines.length}`;
  };
  show(0);
  step.querySelector(".ac-prev").addEventListener("click", () => show(i - 1));
  step.querySelector(".ac-next").addEventListener("click", () => show(i + 1));
  rule.classList.add("stepping");
  step.hidden = false;
}
