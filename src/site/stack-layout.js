// How algorithms stack, drawn as a scaffold: a row a level, the highest at the top, each algorithm a box holding its
// code, a short name, and its band and score; a line for each edge of the tree, where a rests on b directly when nothing
// else a rests on reaches b, drawn at right angles and ending in a dot where it lands. Those with the same targets in a
// row share one line, a bus, with a dot at each join; one that three or more rest on, where no other line must pass it,
// is a floor across the whole width. One drawing for the build (tools/pages.mjs and tools/site.mjs write it into the
// page) and for the page (src/site/stack-explore.js, the map a visitor moves through). It touches no DOM.
export const BOX = { W: 152, H: 66, FH: 30, GAP: 16, LANE: 8, LW: 64, TRACK: 8, PADC: 14, TOP: 8, R: 2.6 };

// what each algorithm rests on, all the way down
export function reacher(by) {
  const reach = new Map();
  const reachOf = (c) => {
    if (!reach.has(c)) { const s = new Set(); for (const r of by[c].rests_on || []) { s.add(r); for (const x of reachOf(r)) s.add(x); } reach.set(c, s); }
    return reach.get(c);
  };
  return reachOf;
}
// what `a` rests on directly: each b it names that no other b' it names reaches
export const direct = (by, reachOf, a) => (by[a].rests_on || []).filter((b) => !(by[a].rests_on || []).some((o) => o !== b && reachOf(o).has(b)));

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// a name set in a box: its first clause, on at most two lines as wide as the box holds at 12 px Inter, the last cut
// short with an ellipsis if it must be. The widths are Inter's, rounded up, so a line never leaves its box (a test in
// the browser measures them)
const em = (ch) => (/[ijlI.,:;'’!|]/.test(ch) ? 0.3 : /[ftr()[\]\s-]/.test(ch) ? 0.4 : /[mwMW]/.test(ch) ? 0.92 : /[A-Z0-9]/.test(ch) ? 0.72 : 0.6);
export const textWidth = (s, px) => [...s].reduce((w, ch) => w + em(ch) * px, 0);
// a code's letters in the monospace face at 9 px, with their spacing, rounded up
const CODE_CH = 6;
export function nameLines(name, width = BOX.W - 18, px = 12, most = 2) {
  let s = name;
  const cut = s.search(/, |; | — /);
  if (cut >= 10) s = s.slice(0, cut);
  const lines = [];
  for (const word of s.split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`, px) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (lines.length <= most) return lines;
  const kept = lines.slice(0, most);
  let tail = `${kept[most - 1]} ${lines[most]}`;
  while (tail.length && textWidth(`${tail}…`, px) > width) tail = tail.slice(0, -1);
  kept[most - 1] = `${tail.replace(/[\s,;:]+$/, "")}…`;
  return kept;
}

// `seen`, the algorithms drawn, in the order to start from, and `edges` between them: where each box, floor, line and dot
// goes. The rows are the levels, a floor its own row under the boxes of its level. A line that passes a row passes it in
// a lane of its own, a gap kept for it among that row's boxes. The widest row is packed; every other row is moved, box by
// box and lane by lane, over the mean of what it joins, kept in order, apart and inside the width, sweeping down and up
// until it settles. Between two rows each line has a track of its own, so no two lines run together
// `wrap`, the most boxes a row holds: a level with more is set on several rows, those most landed on from above at the
// top of it and those that rest most on what is below at its foot
export function scaffold(by, seen, edges, { wrap = Infinity } = {}) {
  const { W: BW, H: BH, FH, GAP, LANE, LW, TRACK, PADC, TOP } = BOX;
  const lv = (c) => by[c].level;
  const from = new Map(seen.map((c) => [c, []])), into = new Map(seen.map((c) => [c, []]));
  for (const [a, b] of edges) { from.get(a).push(b); into.get(b).push(a); }
  const levels = [...new Set(seen.map(lv))].sort((a, b) => b - a);
  // a floor: three or more land on it, and no line from above its level must pass it to reach one lower
  const floor = new Set(), most = Math.max(...levels.map((k) => seen.filter((c) => lv(c) === k).length));
  if (most >= 3) for (const k of levels) {
    const can = seen.filter((c) => lv(c) === k && into.get(c).length >= 3).sort((a, b) => into.get(b).length - into.get(a).length);
    const f = can.find((x) => !edges.some(([a, b]) => a !== x && lv(a) >= k && lv(b) < k));
    if (f) floor.add(f);
  }
  const rows = [];
  for (const k of levels) {
    const boxes = seen.filter((c) => lv(c) === k && !floor.has(c));
    const n = Math.ceil(boxes.length / wrap), per = Math.ceil(boxes.length / Math.max(1, n));
    if (n > 1) boxes.sort((a, b) => from.get(a).length - into.get(a).length - (from.get(b).length - into.get(b).length));
    for (let i = 0; i < boxes.length; i += per) rows.push({ kind: "box", level: k, items: boxes.slice(i, i + per).map((code) => ({ code, w: BW })) });
    for (const f of seen.filter((c) => lv(c) === k && floor.has(c))) rows.push({ kind: "floor", level: k, code: f, items: [] });
  }
  const rowOf = new Map(), itemOf = new Map();
  rows.forEach((r, i) => { if (r.kind === "floor") rowOf.set(r.code, i); for (const it of r.items) { rowOf.set(it.code, i); itemOf.set(it.code, it); } });
  // the lines: one for each algorithm's edges down, joined with another's in its row where the two land on the same,
  // unless they land only on floors, where each comes straight down
  const nets = [];
  for (const a of seen) {
    if (!from.get(a).length) continue;
    const key = [...from.get(a)].sort().join(" "), r = rowOf.get(a), floored = from.get(a).every((b) => floor.has(b));
    const same = !floor.has(a) && !floored && nets.find((n) => n.row === r && n.key === key && !n.floor);
    if (same) same.from.push(a);
    else nets.push({ id: nets.length, row: r, key, floor: floor.has(a), from: [a], to: [...from.get(a)], lane: new Map() });
  }
  for (const n of nets) {
    const end = Math.max(...n.to.map((t) => rowOf.get(t)));
    for (let r = n.row + 1; r < end; r++) {
      if (rows[r].kind === "floor") throw new Error(`a line from ${n.from.join(", ")} passes the floor ${rows[r].code}`);
      const it = { net: n.id, w: LANE };
      rows[r].items.push(it);
      n.lane.set(r, it);
    }
  }
  // what each box or lane joins, a row up and a row down
  const near = new Map(), join = (p, q) => { if (p && q) { near.get(p).push(q); near.get(q).push(p); } };
  for (const r of rows) for (const it of r.items) near.set(it, []);
  for (const n of nets) {
    const ups = n.from.map((a) => itemOf.get(a));
    for (let r = n.row + 1; ; r++) {
      const downs = [...n.to.filter((t) => rowOf.get(t) === r).map((t) => itemOf.get(t)), n.lane.get(r)].filter(Boolean);
      for (const u of ups) for (const d of downs) join(u, d);
      if (!n.lane.has(r)) break;
      ups.length = 0; ups.push(n.lane.get(r));
    }
  }
  const gapOf = (p, q) => (p.net !== undefined && q.net !== undefined ? 6 : p.net !== undefined || q.net !== undefined ? 10 : GAP);
  const sum = (its) => its.reduce((s, it, i) => s + it.w + (i ? gapOf(its[i - 1], it) : 0), 0);
  const boxRows = rows.filter((r) => r.kind === "box");
  const width = Math.max(BW, ...boxRows.map((r) => sum(r.items)));
  for (const r of boxRows) { let x = LW + (width - sum(r.items)) / 2; r.items.forEach((it, i) => { if (i) x += gapOf(r.items[i - 1], it); it.x = x; x += it.w; }); }
  const mid = (it) => it.x + it.w / 2;
  for (let pass = 0; pass < 8; pass++) {
    for (const r of pass % 2 ? [...boxRows].reverse() : boxRows) {
      const want = new Map(r.items.map((it) => { const n = near.get(it).filter((q) => q.x !== undefined); return [it, n.length ? n.reduce((s, q) => s + mid(q), 0) / n.length : mid(it)]; }));
      r.items.sort((a, b) => want.get(a) - want.get(b));
      const packed = sum(r.items) >= width - 0.5;
      let end = LW;
      r.items.forEach((it, i) => { const g = i ? gapOf(r.items[i - 1], it) : 0; it.x = packed ? end + g : Math.max(want.get(it) - it.w / 2, end + g, LW); end = it.x + it.w; });
      let over = end - (LW + width);
      for (let i = r.items.length - 1; i >= 0 && over > 0; i--) {
        const it = r.items[i]; it.x -= over;
        over = i ? r.items[i - 1].x + r.items[i - 1].w + gapOf(r.items[i - 1], it) - it.x : 0;
      }
    }
  }
  for (const r of boxRows) for (const it of r.items) it.x = Math.round(it.x * 10) / 10;
  for (const r of rows) if (r.kind === "floor") r.items.push(Object.assign({ code: r.code, x: LW, w: width, floor: true }));
  for (const r of rows) if (r.kind === "floor") itemOf.set(r.code, r.items[0]);
  // where each line meets each box: a box's line leaves from the middle of its foot; the lines landing on a box are set
  // along its head in the order they come from; on a floor, each lands straight under where it comes from
  const upX = (n, c) => (n.row === c ? n.from.map((a) => (n.floor ? null : mid(itemOf.get(a)))) : n.lane.has(c) ? [mid(n.lane.get(c))] : []);
  const port = new Map(); // `${net} ${code}` → x
  for (const t of seen) {
    const tIt = itemOf.get(t), ins = nets.filter((n) => n.to.includes(t)), c = rowOf.get(t) - 1;
    const comes = (n) => { const xs = upX(n, c).filter((x) => x !== null); return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : mid(tIt); };
    if (tIt.floor) for (const n of ins) { const xs = upX(n, c).filter((x) => x !== null).sort((a, b) => a - b); port.set(`${n.id} ${t}`, xs.length ? xs[(xs.length - 1) >> 1] : null); }
    else ins.sort((a, b) => comes(a) - comes(b)).forEach((n, i) => port.set(`${n.id} ${t}`, tIt.x + (tIt.w * (i + 1)) / (ins.length + 1)));
  }
  // where a line comes down into a row at the place another goes on down from the row above, or two go down side by side,
  // the lower is moved aside a little, a lane within its gap or a landing along its box's head, so that no two lines
  // ever meet: track by track cannot keep apart two that cross over between two rows
  for (let c = 0; c < rows.length - 1; c++) {
    const ups = [], downs = [];
    for (const n of nets) {
      if (n.row === c && !n.floor) for (const a of n.from) ups.push({ n, x: mid(itemOf.get(a)) });
      if (n.lane.has(c)) ups.push({ n, x: mid(n.lane.get(c)) });
      if (n.row > c) continue;
      if (n.lane.has(c + 1)) downs.push({ n, lane: n.lane.get(c + 1) });
      for (const t of n.to) if (rowOf.get(t) === c + 1 && !itemOf.get(t).floor) downs.push({ n, t, box: itemOf.get(t) });
    }
    const xOf = (d) => (d.lane ? mid(d.lane) : port.get(`${d.n.id} ${d.t}`));
    const placed = [];
    for (const d of downs) {
      for (let tries = 0; tries < 8; tries++) {
        const x = xOf(d), clash = [...ups.filter((u) => u.n !== d.n), ...placed.map((p) => ({ x: xOf(p) }))].find((u) => Math.abs(u.x - x) < 4);
        if (!clash) break;
        let to = x + (x >= clash.x ? 4.5 - (x - clash.x) : -(4.5 - (clash.x - x)));
        if (d.box) to = Math.min(d.box.x + d.box.w - 6, Math.max(d.box.x + 6, to));
        if (d.lane) d.lane.x += to - x; else port.set(`${d.n.id} ${d.t}`, Math.round(to * 10) / 10);
        if (Math.abs(to - x) < 0.05) break;
      }
      placed.push(d);
    }
  }
  // each channel between two rows: a run for each line there, from its highest points to its lowest, on a track of its own
  const chans = rows.slice(0, -1).map(() => ({ segs: [], tracks: 0 }));
  for (const n of nets) {
    for (let c = n.row; c < rows.length - 1; c++) {
      const dn = [...n.to.filter((t) => rowOf.get(t) === c + 1).map((t) => ({ t, x: port.get(`${n.id} ${t}`) })), ...(n.lane.has(c + 1) ? [{ lane: c + 1, x: mid(n.lane.get(c + 1)) }] : [])];
      if (!dn.length) break;
      const known = dn.map((d) => d.x).filter((x) => x !== null);
      const fx = known.length ? Math.min(LW + width - 24, Math.max(LW + 24, known.reduce((s, x) => s + x, 0) / known.length)) : LW + width / 2;
      const up = n.row === c ? n.from.map((a) => ({ a, x: n.floor ? fx : mid(itemOf.get(a)) })) : [{ lane: c, x: mid(n.lane.get(c)) }];
      for (const d of dn) if (d.x === null) { d.x = up[(up.length - 1) >> 1].x; port.set(`${n.id} ${d.t}`, d.x); }
      let xs = [...up, ...dn].map((p) => p.x);
      // a line all but straight is drawn straight, and the lane it goes on down through moves with it, so the next
      // channel takes it from where it is drawn
      if (Math.max(...xs) - Math.min(...xs) < 0.5) {
        for (const p of [...up, ...dn]) p.x = up[0].x;
        for (const d of dn) if (d.lane !== undefined) { const l = n.lane.get(d.lane); l.x += up[0].x - mid(l); }
        xs = xs.map(() => up[0].x);
      }
      chans[c].segs.push({ net: n, up, dn, lo: Math.min(...xs), hi: Math.max(...xs) });
    }
  }
  // a line that comes down where another goes on down, at the same place, takes the higher track, so the two never meet;
  // the rest take the lowest track free along their run
  for (const ch of chans) {
    const runs = ch.segs.filter((s) => s.hi - s.lo >= 0.5);
    for (const s of ch.segs) if (s.hi - s.lo < 0.5) s.track = -1;
    const above = new Map(runs.map((s) => [s, runs.filter((o) => o !== s && o.up.some((p) => s.dn.some((q) => Math.abs(p.x - q.x) < 4)))]));
    const taken = [], left = [...runs].sort((a, b) => a.lo - b.lo);
    while (left.length) {
      const i = Math.max(0, left.findIndex((s) => above.get(s).every((o) => o.track !== undefined || !left.includes(o))));
      const s = left.splice(i, 1)[0], least = Math.max(0, ...above.get(s).filter((o) => o.track !== undefined).map((o) => o.track + 1));
      let t = least;
      while ((taken[t] || []).some(([lo, hi]) => lo < s.hi + 12 && s.lo < hi + 12)) t++;
      (taken[t] ||= []).push([s.lo, s.hi]); s.track = t;
    }
    ch.tracks = taken.length;
    ch.h = Math.max(30, 2 * PADC + Math.max(0, ch.tracks - 1) * TRACK);
  }
  let y = TOP;
  rows.forEach((r, i) => { r.y = y; r.h = r.kind === "floor" ? FH : BH; y += r.h; if (i < chans.length) { chans[i].y = y; y += chans[i].h; } });
  const H = y + 8, W = LW + width + 8;
  const place = new Map();
  for (const r of rows) for (const it of r.items) if (it.code) place.set(it.code, { x: it.x, y: r.y, w: it.w, h: r.h, floor: !!it.floor });
  // the lines as paths: up from each point above to its track, along the track, down to each point below; a dot where a
  // line lands on a box, and where three ways meet on a track
  const f1 = (v) => Math.round(v * 10) / 10;
  for (const n of nets) { n.d = []; n.dots = []; n.top = new Map(); }
  chans.forEach((ch, c) => {
    for (const s of ch.segs) {
      const n = s.net, ty = s.track < 0 ? ch.y + ch.h / 2 : ch.y + PADC + s.track * TRACK;
      // a line straight down through the channel is drawn in one piece, from where it comes to where it goes
      if (s.track < 0) {
        const p = s.up[0], from = p.lane !== undefined ? n.top.get(p.lane) : rows[c].y + rows[c].h;
        for (const q of s.dn) {
          if (q.lane !== undefined) { n.top.set(q.lane, from); continue; }
          n.d.push(`M${f1(q.x)} ${f1(from)}V${f1(rows[c + 1].y)}`);
          n.dots.push([f1(q.x), f1(rows[c + 1].y), "land"]);
        }
        continue;
      }
      for (const p of s.up) n.d.push(`M${f1(p.x)} ${f1(p.lane !== undefined ? n.top.get(p.lane) : rows[c].y + rows[c].h)}V${f1(ty)}`);
      if (s.track >= 0) n.d.push(`M${f1(s.lo)} ${f1(ty)}H${f1(s.hi)}`);
      for (const p of s.dn) {
        if (p.lane !== undefined) { n.top.set(p.lane, ty); continue; }
        n.d.push(`M${f1(p.x)} ${f1(ty)}V${f1(rows[c + 1].y)}`);
        n.dots.push([f1(p.x), f1(rows[c + 1].y), "land"]);
      }
      if (s.track >= 0) {
        for (const x of new Set([...s.up, ...s.dn].map((p) => f1(p.x)))) {
          const deg = (s.up.some((p) => f1(p.x) === x) ? 1 : 0) + (s.dn.some((p) => f1(p.x) === x) ? 1 : 0) + (x > f1(s.lo) ? 1 : 0) + (x < f1(s.hi) ? 1 : 0);
          if (deg >= 3) n.dots.push([x, f1(ty), "join"]);
        }
      }
    }
  });
  // each level's label, at the middle of its rows of boxes (or of its floor, where it has only that), and the band it spans
  const labels = levels.map((k) => {
    const mine = rows.filter((r) => r.level === k), boxed = mine.filter((r) => r.kind === "box"), at = boxed.length ? boxed : mine;
    const top = at[0].y, foot = at[at.length - 1].y + at[at.length - 1].h;
    return { k, y: Math.round(((top + foot) / 2 + 4) * 10) / 10, y0: mine[0].y, y1: mine[mine.length - 1].y + mine[mine.length - 1].h };
  });
  return { rows, place, nets: nets.map((n) => ({ from: n.from, to: n.to, d: n.d.join(""), dots: n.dots })), labels, W, H, width };
}

// what the drawing says rests on what, read back from it: every pair a line joins, from a box it leaves to a box it lands
// on. It must say only what the library declares, and the declared, so far as it is drawn, must follow from what it says
export function verify(by, seen, s) {
  const said = s.nets.flatMap((n) => n.from.flatMap((a) => n.to.map((b) => [a, b])));
  for (const [a, b] of said) if (!(by[a].rests_on || []).includes(b)) throw new Error(`the drawing says ${a} rests on ${b}; the library does not`);
  const down = new Map(seen.map((c) => [c, new Set()]));
  const close = (c, seenNow = new Set()) => { for (const [a, b] of said) if (a === c && !seenNow.has(b)) { seenNow.add(b); close(b, seenNow); } return seenNow; };
  for (const a of seen) { const r = close(a); down.set(a, r); for (const b of by[a].rests_on || []) if (seen.includes(b) && !r.has(b)) throw new Error(`${a} rests on ${b}, and nothing drawn says so`); }
  // no line runs along another's, and none ends on another's: what touches is one line
  const segs = s.nets.flatMap((n, i) => [...n.d.matchAll(/M([\d.]+) ([\d.]+)([VH])([\d.]+)/g)].map((m) => ({ i, x: +m[1], y: +m[2], k: m[3], to: +m[4] })));
  const on = (p, q) => (q.k === "H" ? Math.abs(p.y - q.y) < 0.05 && p.x >= Math.min(q.x, q.to) - 0.05 && p.x <= Math.max(q.x, q.to) + 0.05 : Math.abs(p.x - q.x) < 0.05 && p.y >= Math.min(q.y, q.to) - 0.05 && p.y <= Math.max(q.y, q.to) + 0.05);
  const endsOf = (q) => (q.k === "H" ? [{ x: q.x, y: q.y }, { x: q.to, y: q.y }] : [{ x: q.x, y: q.y }, { x: q.x, y: q.to }]);
  for (const p of segs) for (const q of segs) {
    if (p.i === q.i) continue;
    for (const e of endsOf(p)) if (on(e, q)) throw new Error(`a line from ${s.nets[p.i].from.join(", ")} touches one from ${s.nets[q.i].from.join(", ")} at ${e.x}, ${e.y}`);
  }
  // and no line crosses a box: each meets a box only at the foot it leaves or the head it lands on
  for (const q of segs) for (const [code, b] of s.place) {
    const [x0, x1] = q.k === "H" ? [Math.min(q.x, q.to), Math.max(q.x, q.to)] : [q.x, q.x], [y0, y1] = q.k === "V" ? [Math.min(q.y, q.to), Math.max(q.y, q.to)] : [q.y, q.y];
    if (x1 > b.x + 0.05 && x0 < b.x + b.w - 0.05 && y1 > b.y + 0.05 && y0 < b.y + b.h - 0.05) throw new Error(`a line from ${s.nets[q.i].from.join(", ")} crosses ${code}`);
  }
  return said.length;
}

// the chains through each drawn algorithm: x lies on c's chain where x is c, under c or over c by what is drawn; a line
// lies on it where it joins a pair on a path through c. Written as classes, c-CODE, that the stylesheet lights when CODE's
// box is pointed at or has focus (tools/chains.mjs writes the rules)
export function chainsOf(seen, s) {
  const said = s.nets.flatMap((n) => n.from.flatMap((a) => n.to.map((b) => [a, b])));
  const down = new Map(seen.map((c) => [c, new Set()]));
  const go = (c, acc) => { for (const [a, b] of said) if (a === c && !acc.has(b)) { acc.add(b); go(b, acc); } return acc; };
  for (const c of seen) go(c, down.get(c));
  const box = new Map(seen.map((x) => [x, seen.filter((c) => c === x || down.get(c).has(x) || down.get(x).has(c))]));
  const net = s.nets.map((n) => seen.filter((c) => n.from.some((a) => a === c || down.get(c).has(a)) || n.to.some((b) => b === c || down.get(b).has(c))));
  return { box, net };
}

// the drawing as SVG: the level of each row at the left; each line, a group of one path and its dots; each box, a link
// (or what `tag` names) to its page with a title saying what it is and rests on. `cls(code)` adds a box's own classes
// `bands` shades every other level behind its rows, where a level takes several; `ids` gives each box an id, its code in
// lower case, for a link to land on
export function markup(by, seen, s, { cls = () => "", href = (c) => `/algorithms/${c.toLowerCase()}/#stack`, note = () => "", bands = false, ids = false } = {}) {
  const ch = chainsOf(seen, s), R = BOX.R;
  const shade = bands ? s.labels.filter((l, i) => i % 2 === 0).map((l) => `<rect class="sx-lv" x="0" y="${l.y0 - 8}" width="${s.W}" height="${l.y1 - l.y0 + 16}" rx="8"/>`).join("") : "";
  const levels = shade + s.labels.map((l) => `<text class="sm-level" x="0" y="${l.y}">level ${l.k}</text>`).join("");
  const nets = s.nets.map((n, i) => `<g class="sx-net ${ch.net[i].map((c) => `c-${c}`).join(" ")}" data-from="${n.from.join(" ")}" data-to="${n.to.join(" ")}"><path d="${n.d}"/>${n.dots.map(([x, y, k]) => `<circle class="sx-${k}" cx="${x}" cy="${y}" r="${k === "land" ? R : R - 0.4}"/>`).join("")}</g>`).join("");
  const boxes = seen.map((c) => {
    const p = s.place.get(c);
    return `<a href="${href(c)}"${ids ? ` id="${c.toLowerCase()}"` : ""} class="${boxClass(c, p, ch, cls(c))}" data-code="${c}" transform="translate(${p.x} ${p.y})">${boxInner(by, c, p, note(c))}</a>`;
  }).join("");
  return { back: `${levels}${nets}`, boxes };
}

// a box's classes: sx-node, floor if it is one, n-CODE, and c-X for each X on whose chain it lies, then its own
export const boxClass = (c, p, ch, own = "") => `sx-node${p.floor ? " floor" : ""} n-${c} ${ch.box.get(c).map((x) => `c-${x}`).join(" ")}${own ? ` ${own}` : ""}`;
// what a box holds: its title, its frame, its code, its name and its band and score; a floor has them on one line.
// `note` ends the title, what the box is to the page
export function boxInner(by, c, p, note = "") {
  const x = by[c], band = x.band ? `${x.band} · ${x.cds}` : "", W = p.w;
  const title = `<title>${esc(`${c}: ${x.name}. ${band ? `${band}, l` : "L"}evel ${x.level}. ${(x.rests_on || []).length ? `Rests on ${x.rests_on.join(", ")}` : "Rests on no other algorithm"}. ${x.credit ? `Credit: ${x.credit}` : "Written for fastwsp"}.${note ? ` ${note.replace(/^./, (ch) => ch.toUpperCase())}.` : ""}`)}</title>`;
  const dot = (cx, cy) => (x.band ? `<circle class="bd-${x.band.toLowerCase()}" cx="${cx}" cy="${cy}" r="3"/>` : "");
  const tw = textWidth(band, 10), cy = p.h / 2;
  if (p.floor) {
    // the code at the left, the band and score at the right, the name between them where it fits
    const l = 12 + c.length * CODE_CH + 16, r = W - 12 - tw - 11 - 16, nm = r - l >= 60 ? nameLines(x.name, r - l, 12, 1)[0] : "";
    return `${title}<rect width="${W}" height="${p.h}" rx="6"/><text class="sx-code" x="12" y="${cy + 3.5}">${c}</text>${nm ? `<text class="sx-name" x="${(l + r) / 2}" y="${cy + 4.5}" text-anchor="middle">${esc(nm)}</text>` : ""}${band ? `${dot(W - 12 - tw - 8, cy)}<text class="sx-band" x="${W - 12}" y="${cy + 3.5}" text-anchor="end">${band}</text>` : ""}`;
  }
  const lines = nameLines(x.name), ny = lines.length === 1 ? [39] : [34, 48], start = W / 2 - (tw + 11) / 2;
  return `${title}<rect width="${W}" height="${p.h}" rx="6"/><text class="sx-code" x="${W / 2}" y="16" text-anchor="middle">${c}</text>${lines.map((l, i) => `<text class="sx-name" x="${W / 2}" y="${ny[i]}" text-anchor="middle">${esc(l)}</text>`).join("")}${band ? `${dot(start + 3, 57.5)}<text class="sx-band" x="${start + 11}" y="61">${band}</text>` : ""}`;
}

// the map with one algorithm in the middle: it, all it rests on, and those resting on it directly, the lowest first,
// at most `most` of them (the rest counted in `more`); `by` in the library's order
export function stackAround(by, most = 10) {
  const order = Object.keys(by), reachOf = reacher(by);
  const down = new Map(order.map((c) => [c, direct(by, reachOf, c)]));
  const up = new Map(order.map((c) => [c, []]));
  for (const [a, bs] of down) for (const b of bs) up.get(b).push(a);
  const around = (c) => {
    const seen = [c];
    for (const x of order) if (reachOf(c).has(x)) seen.push(x);
    const over = up.get(c).slice().sort((a, b) => by[a].level - by[b].level || order.indexOf(a) - order.indexOf(b));
    const shown = over.slice(0, most), all = [...shown, ...seen];
    const edges = all.flatMap((a) => down.get(a).filter((b) => all.includes(b)).map((b) => [a, b]));
    return { all, edges, over: shown, more: over.length - shown.length, under: seen.slice(1) };
  };
  return { around, up, down };
}
