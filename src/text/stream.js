// A text of any size, through fastwsp: the home page's second tool. The Worker (src/text/stream-worker.js) reads a
// file a piece at a time and never holds it whole; this module is what it does with each piece, and touches no DOM
// or file, so Node runs it too (tests/site.test.mjs checks that it gives the lines the whole-text tool gives).
//
//   pass 1  each run of whole paragraphs: LEX-SPLIT into sentences, LEX-PORTER into stems, each stem a number
//           (the text's own vocabulary, in the order first seen), each sentence counted into a RANK-BM25 Collection
//           (a fold: documents, their summed length, and how many contain each term) and written out as its numbers
//   pass 2  the numbers read back, each sentence scored for the question against the whole text's counts; only the
//           five best are kept
//   pass 3  the text read again, only to give the five their words
//
// LEX-SPLIT ends a paragraph at a line of spaces alone, and nothing crosses it, so a text cut only there splits into
// the very sentences the whole would. A paragraph longer than CAP is cut at a line end instead, and counted.

import { K1, B, PLACES, TOP } from "./text.js";

export const CHUNK = 1 << 20;   // bytes read at a time
export const CAP = 4 << 20;     // characters a paragraph may hold before it is cut at a line end
// what Rust's str::trim takes off (Unicode White_Space): a line of these alone ends a paragraph
const BLANK = /^[\t\n\v\f\r \u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*$/;

// A run of whole paragraphs, as runs of whole paragraphs of about `size` characters or more: what fastwsp is handed
// at once, so the memory it works in follows this and not the megabyte read
export const SUB = 1 << 16;
export function* runsOf(text, size = SUB) {
  let from = 0;
  while (text.length - from > size) {
    let i = text.indexOf("\n", from + size), cut = -1;
    while (i >= 0) {
      const j = text.indexOf("\n", i + 1);
      if (j < 0) break;
      if (BLANK.test(text.slice(i + 1, j))) { cut = j + 1; break; }
      i = j;
    }
    if (cut < 0) break;
    yield text.slice(from, cut);
    from = cut;
  }
  if (from < text.length) yield text.slice(from);
}

// Pieces of text in, whole paragraphs out. feed(piece) gives back the text up to the last line of spaces alone (or
// "" while there is none); end() gives the rest. Line ends are written as LEX-SPLIT reads them: \r\n and \r as \n.
export function cutter({ cap = CAP } = {}) {
  let carry = "", cuts = 0;
  return {
    get cuts() { return cuts; },
    feed(piece) {
      let t = carry + piece, hold = "";
      if (t.endsWith("\r")) { hold = "\r"; t = t.slice(0, -1); }   // its \n may come with the next piece
      t = t.replace(/\r\n?/g, "\n");
      let j = t.lastIndexOf("\n");
      while (j >= 0) {
        const i = t.lastIndexOf("\n", j - 1);
        if (BLANK.test(t.slice(i + 1, j))) break;
        j = i;
      }
      if (j < 0 && t.length > cap) {
        j = t.lastIndexOf("\n");
        if (j < 0) { j = t.lastIndexOf(" ", cap); if (j < 0) j = cap - 1; }
        cuts++;
      }
      carry = (j < 0 ? t : t.slice(j + 1)) + hold;
      return j < 0 ? "" : t.slice(0, j + 1);
    },
    end() { const t = carry.replace(/\r\n?/g, "\n"); carry = ""; return t; },
  };
}

// Pass 1: the counts. add(text) counts its sentences and gives back their stems' numbers, each sentence written as
// its length and then its numbers, for pass 2 to read back.
export function counter(fw, rules) {
  const { lex } = fw.ground, { Collection } = fw.measure.rank;
  const splitter = lex.Splitter.read(rules.splitter), porter = lex.SuffixRules.read(rules.porter);
  const vocabulary = new Map(), stemOf = new Map(), collection = new Collection();
  let sentences = 0, words = 0, paragraphs = 0;
  const stem = (w) => { let s = stemOf.get(w); if (s === undefined) { s = porter.stem(w); stemOf.set(w, s); } return s; };
  const number = (s) => { let i = vocabulary.get(s); if (i === undefined) { i = vocabulary.size; vocabulary.set(s, i); } return i; };
  return {
    splitter, porter, collection, vocabulary,
    get sentences() { return sentences; }, get words() { return words; }, get paragraphs() { return paragraphs; },
    add(text) {
      const out = [];
      for (const run of runsOf(text)) {
        const pieces = splitter.split(run);
        const found = pieces.paragraphs().length, all = pieces.sentences();
        pieces.free?.();
        paragraphs += found;
        for (const s of all) {
          const terms = splitter.words(s).map((w) => number(stem(w)));
          collection.add(terms);
          out.push(terms.length, ...terms);
          words += terms.length;
        }
        sentences += all.length;
      }
      return Uint32Array.from(out);
    },
    // the question's stems, as numbers in this text's vocabulary (one not in it is not asked)
    asked(question) {
      return [...new Set(splitter.words(question).map((w) => vocabulary.get(stem(w))).filter((i) => i !== undefined))];
    },
    // each stem and the number of sentences that hold it, the most first (a tie: the one seen first)
    table() {
      const rows = [...vocabulary].map(([s, i]) => [s, collection.containing(i), i]);
      rows.sort((a, b) => b[1] - a[1] || a[2] - b[2]);
      return rows.map(([s, n]) => [s, n]);
    },
    free() { splitter.free?.(); porter.free?.(); collection.free?.(); },
  };
}

// Pass 2: each sentence's score, read back from pass 1's numbers, with the five best kept. A sentence that holds no
// asked stem scores 0 and is not sent to fastwsp; the order is RANK-BM25's own: the highest first, a tie to the
// lower index.
export function scorer(collection, asked, { top = TOP } = {}) {
  const want = new Set(asked), best = [];
  let at = 0, rest = new Uint32Array(0), scored = 0;
  const keep = (i, s) => {
    if (best.length === top && s <= best[top - 1][1]) return;
    let k = best.length;
    while (k > 0 && s > best[k - 1][1]) k--;
    best.splice(k, 0, [i, s]);
    if (best.length > top) best.pop();
  };
  return {
    get best() { return best.map(([i, s]) => [i, String(s)]); },
    get scored() { return scored; },
    // numbers as pass 1 wrote them; a sentence cut off at the end waits for the next
    read(nums) {
      const all = rest.length ? Uint32Array.from([...rest, ...nums]) : nums;
      let p = 0;
      while (p < all.length && p + 1 + all[p] <= all.length) {
        const n = all[p], terms = all.subarray(p + 1, p + 1 + n);
        let s = 0n;
        if (asked.length && terms.some((t) => want.has(t))) { s = BigInt(collection.bm25(asked, Array.from(terms), `${K1[0]}/${K1[1]}`, `${B[0]}/${B[1]}`, PLACES)); scored++; }
        keep(at++, s);
        p += 1 + n;
      }
      rest = all.slice(p);
    },
  };
}

// Pass 3: the words of the sentences wanted, by index, from the text read again in the same runs
export function finder(fw, rules, wanted) {
  const splitter = fw.ground.lex.Splitter.read(rules.splitter), found = new Map(), want = new Set(wanted);
  let at = 0;
  return {
    found,
    add(text) {
      for (const run of runsOf(text)) {
        if (found.size === want.size) return;
        const pieces = splitter.split(run), all = pieces.sentences();
        pieces.free?.();
        for (const s of all) { if (want.has(at)) found.set(at, s); at++; }
      }
    },
    free() { splitter.free?.(); },
  };
}

// the lines it prints: the whole-text tool's first and third
export const streamLines = (r) => [
  `sentences ${r.sentences}, words ${r.words}, distinct stems ${r.distinct}`,
  `top ${r.top}: ${r.best.map(([i, s]) => `${i}:${s}`).join(" ") || "none"}`,
];

// The three passes over pieces held in memory, for Node and the tests; the Worker does the same over a file.
export function streamAll(fw, rules, pieces, { question, top = TOP, cap = CAP } = {}) {
  const c = counter(fw, rules), cut = cutter({ cap }), nums = [];
  const runs = (each) => { const k = cutter({ cap }); for (const p of pieces) { const t = k.feed(p); if (t) each(t); } const t = k.end(); if (t) each(t); };
  for (const p of pieces) { const t = cut.feed(p); if (t) nums.push(c.add(t)); }
  const last = cut.end();
  if (last) nums.push(c.add(last));
  const asked = c.asked(question), s = scorer(c.collection, asked, { top });
  for (const n of nums) s.read(n);
  const f = finder(fw, rules, s.best.map(([i]) => i));
  runs((t) => f.add(t));
  const r = { sentences: c.sentences, words: c.words, distinct: c.vocabulary.size, paragraphs: c.paragraphs, cuts: cut.cuts, top, best: s.best, asked: asked.map((i) => [...c.vocabulary.keys()][i]), texts: s.best.map(([i]) => f.found.get(i)) };
  c.free(); f.free();
  return r;
}

// A made-up text of any size, for a visitor with no big file at hand: paragraphs of sentences put together from a few
// phrases by a seeded generator, so the same size gives the same text. pieces(bytes) yields it a piece at a time.
const SUBJECTS = ["A network", "The weight", "Each unit", "A bound", "The rounding", "Every table", "A box", "The interval", "The machine", "The ledger", "A fraction", "The score", "Each rule", "A fold", "The stream", "Every vector"];
const VERBS = ["keeps", "splits", "agrees on", "rounds", "drops", "settles", "counts", "writes", "reads", "checks", "breaks", "repairs", "ranks", "folds", "holds", "names"];
const OBJECTS = ["the decision", "an exact sum", "a weight by hand", "the inputs into boxes", "every record", "a rounded value", "the same function", "its own fingerprint", "a list of weights", "the worst case", "a table of rules", "each sentence", "the whole text", "one scale", "the last batch", "a fixed memory"];
const TAILS = ["", "", " before the next step", " so two machines agree", " without a float", " one piece at a time", " as the paper wrote it", " and nothing more", " when the interval leaves no doubt", " in a Worker"];
export function* made(bytes, seed = 2026) {
  let x = seed >>> 0 || 1;
  const r = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
  let written = 0, piece = "";
  while (written < bytes) {
    const n = 2 + r(5), para = [];
    for (let k = 0; k < n; k++) para.push(`${SUBJECTS[r(16)]} ${VERBS[r(16)]} ${OBJECTS[r(16)]}${TAILS[r(10)]}${r(7) ? "." : "?"}`);
    piece += para.join(" ") + "\n\n";
    if (piece.length >= 1 << 16) { written += piece.length; yield piece; piece = ""; }
  }
  if (piece) yield piece;
}
