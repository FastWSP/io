// The design's side list, to find in: every chapter, every section under it and every part of §6, by its number, its
// title, the question this site's guide says it answers and the algorithms it designs; and once the design's own text
// has come (/lld/search.json, written by tools/lld-pages.mjs and fetched the first time the find is used), by any words
// in it, a few words around the first found shown under the section. Every word typed must be found, in any order;
// accents and case are ignored, and a section's number alone finds that section. A chapter stays in view, quieter,
// when only sections under it are found; Enter opens a section found by its name before one found in its text, and
// of those, the one whose name holds most of the words, then the one that says them most.
const side = document.querySelector(".lld-side .sw");
if (side) {
  const q = side.querySelector(".sw-q"), n = side.querySelector(".sw-n");
  const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const items = [...side.querySelectorAll("li")].map((li) => {
    const a = li.querySelector(":scope > a");
    return { li, a, find: a.dataset.find, num: a.querySelector(".lld-n").textContent.replace("§", ""), href: a.getAttribute("href"), list: li.parentElement.classList.contains("lld-parts") ? li.parentElement : null };
  });
  const lists = [...side.querySelectorAll(".lld-parts")], folded = new Map(lists.map((u) => [u, u.hidden]));
  let text = null, asked = null;   // the design's text by address, once it has come; the request for it
  const load = () => asked ??= fetch("/lld/search.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((all) => { text = new Map(all.map((e) => [e.h, { x: e.x, f: fold(e.x) }])); })
    .catch(() => { text = new Map(); text.failed = true; })
    .then(() => { if (q.value.trim()) find(); });

  // the text folded a character at a time, with where each folded character came from in the text as written, so
  // that what is found in the folded text is shown, and marked, as it is written (a mark that folding drops, as in a
  // letter with a bar set over it, would otherwise move every place after it)
  const mapped = (t) => {
    if (t.g === undefined) {
      let g = "";
      const from = [];
      for (let i = 0; i < t.x.length;) {
        const ch = String.fromCodePoint(t.x.codePointAt(i)), f = fold(ch);
        for (let k = 0; k < f.length; k++) from.push(i);
        g += f; i += ch.length;
      }
      from.push(t.x.length);
      t.g = g; t.from = from;
    }
    return t;
  };
  // a few words around the first word found, the words typed marked
  const snippet = (t, words) => {
    const { g, from: o, x } = mapped(t), hits = [];
    for (const w of words) for (let i = g.indexOf(w); i >= 0; i = g.indexOf(w, i + w.length)) hits.push([o[i], o[i + w.length]]);
    hits.sort((p, r) => p[0] - r[0]);
    const at = hits.length ? hits[0][0] : 0;
    let from = Math.max(0, at - 50), to = Math.min(x.length, at + 90);
    if (from > 0) { const sp = x.indexOf(" ", from); if (sp >= 0 && sp < at) from = sp + 1; }
    if (to < x.length) { const sp = x.lastIndexOf(" ", to); if (sp > at) to = sp; }
    const span = document.createElement("span");
    span.className = "lld-snip";
    let k = from;
    span.append(from > 0 ? "…" : "");
    for (const [i, j] of hits) {
      if (i < k || i >= to) continue;
      span.append(x.slice(k, i));
      const m = document.createElement("mark"); m.textContent = x.slice(i, Math.min(j, to)); span.append(m);
      k = Math.min(j, to);
    }
    span.append(x.slice(k, to), to < x.length ? "…" : "");
    return span;
  };

  const clear = () => {
    for (const it of items) { it.li.hidden = false; it.li.classList.remove("ctx"); it.li.querySelector(":scope > .lld-snip")?.remove(); }
    for (const u of lists) u.hidden = folded.get(u);
  };
  let found = [];
  const find = () => {
    const words = fold(q.value).replace(/§/g, " ").split(/\s+/).filter(Boolean);
    clear();
    found = [];
    if (!words.length) { n.textContent = ""; return; }
    // a section's number alone, "6.3" or "§11", finds that section and no other
    const num = words.length === 1 && /^\d{1,2}(\.\d+)*$/.test(words[0]) ? words[0] : null;
    for (const it of items) {
      const t = text?.get(it.href);
      it.byName = num ? it.num === num : words.every((w) => it.find.includes(w));
      it.byText = !num && !it.byName && !!t && words.every((w) => t.f.includes(w));
      if (it.byText) it.a.after(snippet(t, words));
    }
    // a chapter shows if it is found or a section under it is; its sections' list opens if one of them is found
    for (const it of items) {
      const kids = it.li.querySelector(":scope > .lld-parts"), under = kids ? items.filter((x) => x.list === kids && (x.byName || x.byText)) : [];
      const hit = it.byName || it.byText;
      if (it.list) { it.li.hidden = !hit; continue; }
      it.li.hidden = !hit && !under.length;
      it.li.classList.toggle("ctx", !hit && under.length > 0);
      if (kids) kids.hidden = !under.length;
    }
    // a section found by its name, its question or the algorithms it designs comes before one found in its text; of
    // those found in the text, the one whose name holds more of the words comes first, then the one that says them
    // more often (the list keeps the design's order; this is the order Enter takes)
    const count = (t, w) => { let k = 0; for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + w.length)) k++; return k; };
    const rank = (it) => [words.filter((w) => it.find.includes(w)).length, words.reduce((a, w) => a + count(text.get(it.href).f, w), 0)];
    const byName = items.filter((it) => it.byName);
    const byText = items.filter((it) => it.byText).map((it) => [it, rank(it)]).sort((x, y) => y[1][0] - x[1][0] || y[1][1] - x[1][1]).map(([it]) => it);
    found = [...byName, ...byText].map((it) => it.a);
    const k = found.length, all = items.length;
    const how = byName.length && byText.length ? ` (${byName.length} by name, ${byText.length} in the text)` : byText.length ? " in the text" : "";
    const reading = num ? "" : !text ? "; the design's text is coming, to find in too" : text.failed ? "; by name only, the design's text did not come" : "";
    n.textContent = k ? `${k} of ${all} sections${how}${reading}: Enter opens ${found[0].querySelector(".lld-n").textContent.replace(/^(?!§)/, "§")}, the arrows move through them` : !text && !num ? "No name has all those words; the design's text is coming, to find in too." : num ? "The design has no section of that number." : "No section has all those words. Fewer words find more.";
  };
  // what the arrows move through, in the order shown: every section in view, or what a find found, never a chapter
  // kept in view only for a section under it
  const shown = () => items.filter((it) => it.a.offsetParent !== null && !it.li.classList.contains("ctx")).map((it) => it.a);

  q.addEventListener("focus", load);
  q.addEventListener("input", () => { load(); find(); });
  q.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const a = found[0]; if (a) { e.preventDefault(); location.href = a.href; } }
    else if (e.key === "ArrowDown") { e.preventDefault(); shown()[0]?.focus(); }
    else if (e.key === "Escape" && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ""; find(); }
  });
  // the arrows move through what is shown; up from the first goes back to the find
  side.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || !e.target.matches("li a")) return;
    const s = shown(), i = s.indexOf(e.target);
    e.preventDefault();
    if (e.key === "ArrowUp" && i === 0) q.focus(); else s[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
  });
}
