// The library's doc comments write their formulas in TeX, between $$ and $$. Browsers draw MathML themselves, so the
// build turns each formula into MathML here: nothing is loaded from another site, and nothing runs on the page. Only
// what the docs and src/data/formulas.json use is read: groups, ^ and _, \frac, sums and max with limits, text and
// upright names, Greek, accents, delimiters and spacing. Anything else is written as it stands, so a new command shows
// rather than vanishes.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const GREEK = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", eta: "η", kappa: "κ", pi: "π", theta: "θ", lambda: "λ", mu: "μ", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", chi: "χ", omega: "ω", Delta: "Δ", Gamma: "Γ", Theta: "Θ", Lambda: "Λ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Omega: "Ω", ell: "ℓ" };
const OPS = { cdot: "·", bullet: "•", in: "∈", notin: "∉", neq: "≠", oplus: "⊕", otimes: "⊗", times: "×", le: "≤", leq: "≤", ge: "≥", geq: "≥", to: "→", mapsto: "↦", pm: "±", infty: "∞", approx: "≈", propto: "∝", ast: "∗", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", Rightarrow: "⇒", Leftrightarrow: "⇔", sim: "∼", subseteq: "⊆", subset: "⊂", subsetneq: "⊊", cup: "∪", cap: "∩", forall: "∀", exists: "∃", top: "⊤", bmod: "mod", "#": "#", "{": "{", "}": "}", lvert: "|", rvert: "|", lVert: "‖", rVert: "‖", vert: "|", Vert: "‖", langle: "⟨", rangle: "⟩", cdots: "⋯", leftarrow: "←", leftrightarrow: "↔", wedge: "∧", vee: "∨", neg: "¬", succ: "≻", ne: "≠", div: "÷", setminus: "∖", gg: "≫", ll: "≪" };
// the dots of a list are a symbol of their own, not an operator, so "1, …, r" is spaced by its commas alone
const DOTS = { ldots: "…", dots: "…" };
const BB = { N: "ℕ", Z: "ℤ", Q: "ℚ", R: "ℝ", C: "ℂ" };
// the script capitals Unicode had before its run of them, which leaves their places in the run empty
const SCRIPT = { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ" };
const SPACE = { ",": "0.1667em", ":": "0.2222em", ";": "0.2778em", quad: "1em", qquad: "2em", " ": "0.25em" };
const BIG = new Set(["sum", "prod"]);
// upright names of functions; max and min take their limits under them, as a sum does, in a display
const FUNCS = new Set(["ln", "log", "exp", "lcm", "gcd", "det", "sin", "cos", "tanh", "max", "min"]);
const LIMITS = new Set(["max", "min"]);
// a delimiter with a size: \big and \Big at TeX's sizes, fixed as TeX's are (a sum beside them with its limits under
// it would otherwise stretch them to its height), \left and \right as tall as what they hold; an l or a \left opens (a
// fence before what it holds), an r or a \right closes, and both grow alike about the axis
const SIZES = { bigl: "1.2em", bigr: "1.2em", big: "1.2em", Bigl: "1.8em", Bigr: "1.8em", Big: "1.8em", left: null, right: null };
const fence = (w, d) => {
  const form = /l$|^left$/.test(w) ? ' form="prefix"' : /r$|^right$/.test(w) ? ' form="postfix"' : "";
  return d === "." ? "" : `<mo fence="true"${form} stretchy="true" symmetric="true"${SIZES[w] ? ` minsize="${SIZES[w]}" maxsize="${SIZES[w]}"` : ""}>${esc(OPS[d] ?? d)}</mo>`;
};

const THIN = '<mspace width="0.1667em"/>';
// a prime as TeX sets it: U+2032 is drawn high already, so as a superscript at a script's size it was a small tick
// above the letter; it is set at the size of what it marks ("+0" keeps that, in an index too) and lowered by a
// superscript's rise, so it stands from just above the letter's top to a third of the way down it, with an index under
// it (W′ₙ)
const PRIME = '<mpadded voffset="-0.36em" scriptlevel="+0"><mo>′</mo></mpadded>';
// an operand ends a term: anything but an operator (an <mo>, not an accent's <mover>), unless it closes a bracket
// what ends an operand: anything but an operator, or a closing bracket, ceiling, floor or angle (so the sign after
// ⌈x⌉ is a sum's, never a sign of what follows)
const operand = (x) => !/^<mo[\s>]/.test(x) || /form="postfix"|>[)\]⌉⌋⟩]<\/mo>$/.test(x);

export function tex(src, { display = true } = {}) {
  let i = 0, named = false;   // named: the atom just read was an \operatorname, spaced as a function's name
  const peek = () => src[i];
  const skip = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const word = () => { const m = /^[A-Za-z]+|^./.exec(src.slice(i)); i += m[0].length; return m[0]; };
  // one argument: a {group} or a single token
  const arg = () => { skip(); if (peek() === "{") { i++; const r = list("}"); i++; return r; } return atom(); };
  const raw = () => { skip(); if (peek() !== "{") return word(); i++; let d = 1, s = ""; while (i < src.length) { const c = src[i++]; if (c === "{") d++; if (c === "}" && !--d) break; s += c; } return s; };
  const row = (xs) => (xs.length === 1 ? xs[0] : `<mrow>${xs.join("")}</mrow>`);
  // whether what comes next, past any limits, opens a bracket: \max(…) and \ln(x) take no space before it
  const opens = () => { let j = i; for (;;) { while (/\s/.test(src[j] || "")) j++; if (src[j] !== "_" && src[j] !== "^") break; j++; while (/\s/.test(src[j] || "")) j++; if (src[j] === "{") { let d = 1; j++; while (j < src.length && d) { if (src[j] === "{") d++; if (src[j] === "}") d--; j++; } } else j++; } return /^(\(|\[|\\left|\\[bB]igl?\b)/.test(src.slice(j)); };
  function atom() {
    named = false;
    skip();
    const c = peek();
    if (c === undefined) return "";
    if (c === "{") { i++; const r = list("}"); i++; return r; }
    if (c === "\\") {
      i++; const w = word();
      if (w in SPACE) return `<mspace width="${SPACE[w]}"/>`;
      if (w in SIZES) { skip(); const d = src[i] === "\\" ? (i++, word()) : src[i++]; return fence(w, d); }
      if (w === "frac" || w === "tfrac" || w === "dfrac") { const a = arg(), b = arg(); return `<mfrac${w === "tfrac" ? ' displaystyle="false"' : ""}>${a}${b}</mfrac>`; }
      // a space at either end of \text is kept as a no-break space: MathML trims plain spaces there, so "for c" read "forc"
      if (w === "text" || w === "mathrm" || w === "operatorname") { const t = raw(); named = w === "operatorname"; return w === "text" ? `<mtext>${esc(t).replace(/^ +| +$/g, (s) => " ".repeat(s.length))}</mtext>` : `<mi mathvariant="normal">${esc(t)}</mi>`; }
      if (w === "texttt" || w === "mathtt") return `<mi mathvariant="monospace">${esc(raw())}</mi>`;
      if (w === "mathbf") return `<mi mathvariant="bold">${esc(raw())}</mi>`;
      // the sets of numbers, double-struck (ℝ, ℤ, …), and script capitals (𝓛 as ℒ): letters of their own in Unicode
      if (w === "mathbb") return `<mi mathvariant="normal">${[...raw()].map((ch) => BB[ch] ?? ch).join("")}</mi>`;
      if (w === "mathcal") return `<mi mathvariant="normal">${[...raw()].map((ch) => SCRIPT[ch] ?? (/[A-Z]/.test(ch) ? String.fromCodePoint(0x1d49c + ch.charCodeAt(0) - 65) : ch)).join("")}</mi>`;
      // n choose k: the two stacked without a rule, in brackets that grow with them
      if (w === "binom") { const a = arg(), b = arg(); return `<mrow><mo fence="true" form="prefix">(</mo><mfrac linethickness="0">${a}${b}</mfrac><mo fence="true" form="postfix">)</mo></mrow>`; }
      if (w === "hat" || w === "bar" || w === "tilde") return `<mover accent="true">${arg()}<mo>${{ hat: "^", bar: "‾", tilde: "~" }[w]}</mo></mover>`;
      if (w === "sqrt") return `<msqrt>${arg()}</msqrt>`;
      // max and min: TeX's thin space each side, none before a bracket of their own (a browser gives a name it does
      // not know a thick space)
      if (LIMITS.has(w)) return `<mo movablelimits="${display ? "false" : "true"}" form="prefix" lspace="0.1667em" rspace="${opens() ? "0" : "0.1667em"}">${w}</mo>`;
      if (FUNCS.has(w)) return `<mi mathvariant="normal">${w}</mi>`;
      if (BIG.has(w)) return `<mo largeop="true" movablelimits="${display ? "false" : "true"}">${w === "sum" ? "∑" : "∏"}</mo>`;
      if (w in GREEK) return `<mi>${GREEK[w]}</mi>`;
      if (w in DOTS) return `<mi>${DOTS[w]}</mi>`;
      // \lvert and \rvert are fences, which take no operator's space inside them: |h|, not | h |
      if (/^[lr][vV]ert$/.test(w)) return `<mo fence="true" form="${w[0] === "l" ? "prefix" : "postfix"}" stretchy="false">${OPS[w]}</mo>`;
      // an arrow keeps its size, as in TeX: MathML would let it stretch, and a stretched arrow's box stands taller than its line
      if (w in OPS) return /^[vV]ert$|^[{}]$|^(?:to|mapsto|Rightarrow|Leftrightarrow|leftarrow|leftrightarrow)$/.test(w) ? `<mo stretchy="false">${esc(OPS[w])}</mo>` : `<mo>${esc(OPS[w])}</mo>`;
      return `<mtext>\\${esc(w)}</mtext>`;
    }
    i++;
    if (/[0-9.]/.test(c)) { let s = c; while (/[0-9.]/.test(src[i] || "") && !(src[i] === "." && !/[0-9]/.test(src[i + 1] || ""))) s += src[i++]; return `<mn>${s}</mn>`; }
    if (/[A-Za-z]/.test(c)) return `<mi>${c}</mi>`;
    if (c === "'") return `<mo>′</mo>`;
    if (c === "-") return `<mo>−</mo>`;
    if (c === "|" || "()[]".includes(c)) return `<mo stretchy="false">${c}</mo>`;   // only \Bigl and \left grow
    return `<mo>${esc(c)}</mo>`;
  }
  // a run of atoms, each with any ^ and _ it carries
  function list(end) {
    const out = [];
    // where a function's name left its thin space, it goes if an operator other than a sum or a product comes next, or
    // nothing: TeX puts none between a name and a relation, a comma or a bracket, nor any at the end of a group; a sign
    // after a name is spaced as one between two terms, as after a letter (TeX would make it the sign of what follows)
    let pending = -1;
    // where each sized fence still open in this run stands: a power or an index on the fence that closes it is the
    // whole group's, as on {\Bigl(…\Bigr)}^2 (a browser leaves a fence that is a script's base at its smallest size)
    const opened = [];
    while (i < src.length) {
      skip();
      if (src[i] === end) break;
      let base = atom(), sub = null, sup = null, after = null;
      const wasNamed = named;
      for (;;) {
        skip();
        if (src[i] === "_" && sub === null) { i++; sub = arg(); }
        else if (src[i] === "^" && sup === null) { i++; sup = arg(); }
        else if (src[i] === "'" && sup === null) { i++; sup = PRIME; }   // W'_ℓ: the prime over the subscript
        else break;
      }
      // a function's name (ln, exp, …, or one of its own, \operatorname{relu}) as TeX sets it: a thin space after an
      // operand before it, and one after it unless a bracket of its own follows
      const fn = /^<mi mathvariant="normal">([A-Za-z0-9]+)<\/mi>$/.exec(base);
      if (fn && (FUNCS.has(fn[1]) || wasNamed)) { if (out.length && operand(out[out.length - 1])) out.push(THIN); if (!opens()) after = THIN; }
      // +, − or ± after an operator, an opening bracket or at the start is a sign: −z, not − z
      if ((base === "<mo>−</mo>" || base === "<mo>+</mo>" || base === "<mo>±</mo>") && !(out.length && operand(out[out.length - 1]))) base = base.replace("<mo>", '<mo form="prefix">');
      if (pending >= 0) { if (/^<mo[\s>]/.test(base) && !/largeop/.test(base)) out.splice(pending, 1); pending = -1; }
      const big = /largeop|movablelimits/.test(base) && display;
      const opener = /^<mo fence="true" form="prefix" stretchy="true"/.test(base);
      if (/^<mo fence="true" form="postfix" stretchy="true"/.test(base) && opened.length) {
        const at = opened.pop();
        if (sub !== null || sup !== null) base = `<mrow>${out.splice(at).join("")}${base}</mrow>`;
      }
      if (sub !== null && sup !== null) base = big ? `<munderover>${base}${sub}${sup}</munderover>` : `<msubsup>${base}${sub}${sup}</msubsup>`;
      else if (sub !== null) base = big ? `<munder>${base}${sub}</munder>` : `<msub>${base}${sub}</msub>`;
      else if (sup !== null) base = `<msup>${base}${sup}</msup>`;
      out.push(base);
      if (opener) opened.push(out.length - 1);
      if (after) { out.push(after); pending = out.length - 1; }
    }
    if (pending >= 0) out.splice(pending, 1);
    return row(out);
  }
  const body = list(undefined);
  return `<math${display ? ' display="block"' : ""}><semantics>${body}<annotation encoding="application/x-tex">${esc(src.trim())}</annotation></semantics></math>`;
}

// a long sum, for a narrow screen: the formula split at each + that stands outside every group and bracket, after its
// first =, so its terms can wrap as words do (a browser never breaks inside one <math>); and two formulas written as
// one, a comma between them, split after the comma, the space written after it left to the space between the two
// <math>. A formula with neither is one piece, as it was.
const OPEN = /^\\(?:\{|lbrace|langle|lfloor|lceil)$/, CLOSE = /^\\(?:\}|rbrace|rangle|rfloor|rceil)$/;
export function terms(src) {
  const parts = [];
  let depth = 0, start = 0, eq = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "\\") {   // a command: a bracket of its own, \{ or \lfloor, counts as one
      const w = /^\\([A-Za-z]+|.)/.exec(src.slice(i))[0];
      if (OPEN.test(w)) depth++;
      else if (CLOSE.test(w)) depth--;
      i += w.length - 1;
      continue;
    }
    if ("{([".includes(c)) depth++;
    else if ("})]".includes(c)) depth--;
    else if (depth === 0 && c === "=") eq = true;
    else if (depth === 0 && eq && c === "+") { parts.push(src.slice(start, i)); start = i; }
    else if (depth === 0 && eq && c === ",") { parts.push(src.slice(start, i + 1)); start = i + 1; eq = false; }
  }
  parts.push(src.slice(start));
  return parts.map((p) => p.trim().replace(/^(?:\\(?:[,:;!]|quad|qquad)\s*)+/, "")).filter(Boolean);
}
// each term after the first begins with its +, which, first in its own <math>, MathML would set as a sign with no
// space after it: it is marked as the operator between two terms that it is, its space before it the one between
// the two <math>, so a term that begins a line begins at its edge
export const texTerms = (src) => terms(src).map((t, k) => (k ? tex(t).replace(/^(<math[^>]*><semantics><mrow>)<mo(?: form="prefix")?>\+<\/mo>/, '$1<mo form="infix" lspace="0">+</mo>') : tex(t))).join(" ");
