// A text as the playground's plays read it (/play/): its paragraphs and sentences by the splitter's rules, each
// sentence's words, and which of those words are terms. A word is a term unless the stop list holds it or it is a
// single character; its term is its stem by Porter's rules of 1980, a final 's taken off first. The rules and the list
// are values, read from /text/: fastwsp holds no language, and which words count as terms is this page's own choice.
//
// It touches no DOM, so the Worker, the page and Node (the site's tests) read a text one way.

export const RULES = { splitter: "/text/lex-splitter.txt", porter: "/text/lex-porter-1980.txt", stop: "/text/stop-english.txt" };
// how much of a text the page shows, however long the text: a play counts all of it; the page draws its first
// sentences, as far as this many of them or this many words, whichever comes sooner, lists this many terms, and
// where a play ranks passages, lists this many of them
export const SHOWN = { sentences: 400, words: 12000, terms: 200, passages: 50 };

// the stop list: the word stop-words, then the words, with any space between them
export function stopList(text) {
  const words = text.trim().split(/\s+/);
  if (words[0] !== "stop-words") throw new Error("the stop list does not begin with the word stop-words");
  return new Set(words.slice(1));
}

// where each of a sentence's words stands in it. The splitter gives a sentence's words in order, in lower case, so
// each is found from where the one before ended. A letter whose lower case is longer than itself would shift every
// place after it: such a sentence, and one a word is not found in, gets null and is drawn with no word marked.
export function locate(sentence, words) {
  const low = sentence.toLowerCase();
  if (low.length !== sentence.length) return null;
  const at = [];
  let from = 0;
  for (const w of words) {
    const i = low.indexOf(w, from);
    if (i < 0) return null;
    at.push(i);
    from = i + w.length;
  }
  return at;
}

// The text read: `step(code, fn)` runs each call into fastwsp, so a caller may time it and sample the module's memory.
//   paragraphs  how many sentences each paragraph holds
//   sentences   each sentence, as written
//   first       where each sentence's words begin among all the words (one more than the sentences, the last the total)
//   term        each word's term, or -1 for a word that is none
//   at, len     where each word stands in its sentence and how long it is; at is -1 through a sentence not located
//   terms       each term's stem; shown, the word it is most often written as; count, how often it occurs
//   asked       for each word of `ask`, the term it is in this text, or -1: a word typed by a visitor, read as the
//               text's own words are
//   phrases     for each of `ask` taken as a run of words, each word with its term: -1 a word that is no term (the
//               stop list holds it, or it is one character), -2 a term this text does not hold
export function read(fw, rules, text, step = (code, fn) => fn(), ask = []) {
  const { lex } = fw.ground;
  const [splitter, porter] = step("read", () => [lex.Splitter.read(rules.splitter), lex.SuffixRules.read(rules.porter)]);
  const stop = stopList(rules.stop);
  try {
    const paragraphs = step("LEX-SPLIT", () => { const pieces = splitter.split(text), p = pieces.paragraphs(); pieces.free?.(); return p; });
    const sentences = paragraphs.flat();
    const known = new Map();                    // a word as written (in lower case) to its term, each stemmed once
    const index = new Map(), terms = [], count = [], forms = [];
    const plain = (w) => w.replace(/’/g, "'").replace(/'s$/, "");
    const counts = (w) => { const p = w.replace(/’/g, "'"), bare = plain(w); return [...bare].length >= 2 && !stop.has(p) && !stop.has(bare); };
    const term = [], at = [], len = [], first = [0];
    step("LEX-PORTER", () => {
      for (const s of sentences) {
        const words = splitter.words(s), where = locate(s, words);
        words.forEach((w, i) => {
          let t = known.get(w);
          if (t === undefined) {
            if (!counts(w)) t = -1;
            else {
              const stem = porter.stem(plain(w));
              t = index.get(stem);
              if (t === undefined) { t = terms.length; index.set(stem, t); terms.push(stem); count.push(0); forms.push(new Map()); }
            }
            known.set(w, t);
          }
          if (t >= 0) { count[t]++; forms[t].set(plain(w), (forms[t].get(plain(w)) || 0) + 1); }
          term.push(t); at.push(where ? where[i] : -1); len.push(w.length);
        });
        first.push(term.length);
      }
    });
    // a term is shown as the word it is most often written as, the first of them where two are as often
    const shown = forms.map((f) => [...f].reduce((best, x) => (x[1] > best[1] ? x : best))[0]);
    const asked = ask.map((word) => {
      const w = splitter.words(String(word))[0];
      return w && counts(w) ? index.get(porter.stem(plain(w))) ?? -1 : -1;
    });
    const phrases = ask.map((phrase) => splitter.words(String(phrase)).map((w) => [w, counts(w) ? index.get(porter.stem(plain(w))) ?? -2 : -1]));
    return {
      paragraphs: paragraphs.map((p) => p.length), sentences, first: Uint32Array.from(first),
      term: Int32Array.from(term), at: Int32Array.from(at), len: Uint16Array.from(len),
      terms, shown, count: Uint32Array.from(count), asked, phrases,
    };
  } finally {
    splitter.free?.(); porter.free?.();
  }
}

// a text file's words as plain text: Markdown's marks taken off (the words kept), and a page of HTML read as a browser
// would show it. `parse(html)` gives a document (the page's own DOMParser); without it, HTML is left as it is.
export function plainText(name, text, parse = null) {
  const kind = /\.(md|markdown)$/i.test(name) ? "markdown" : /\.(html?|xhtml)$/i.test(name) || /^\s*<(!doctype|html)\b/i.test(text) ? "html" : "text";
  if (kind === "markdown") return text
    .replace(/^```.*$/gm, "")                                   // a code fence's own line
    .replace(/!\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")   // an image, its words kept
    .replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")    // a link, its words kept; its address may hold (…)
    .replace(/^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/gm, "$1.\n")      // a heading, closed as a sentence of its own
    .replace(/^\s{0,3}>\s?/gm, "")                              // a quotation's mark
    .replace(/(\*\*|__|\*|_|~~|`)(?=\S)([^*_~`\n]*?\S)\1/g, "$2")  // emphasis and code marks
    .replace(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/gm, "")            // a rule across the page
    .replace(/<[^>\n]+>/g, "")                                  // a tag written into it
    .replace(/\n{3,}/g, "\n\n").trim();
  if (kind === "html" && parse) {
    const doc = parse(text);
    for (const e of doc.querySelectorAll("script, style, noscript, template, svg, math, head, nav, footer")) e.remove();
    // a block ends a paragraph: a line's end after each, and one for a <br>
    for (const e of doc.querySelectorAll("p, div, li, h1, h2, h3, h4, h5, h6, tr, blockquote, section, article, pre, dt, dd, figcaption")) e.append("\n\n");
    for (const e of doc.querySelectorAll("br")) e.replaceWith("\n");
    return (doc.body || doc.documentElement).textContent.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  return text;
}
