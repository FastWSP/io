// The library's doc comments write their formulas in TeX, between $$ and $$. Browsers draw MathML themselves, so the
// build turns each formula into MathML here: nothing is loaded from another site, and nothing runs on the page. Only
// what the docs use is read: groups, ^ and _, \frac, sums with limits, text and upright names, Greek, accents,
// delimiters and spacing. Anything else is written as it stands, so a new command shows rather than vanishes.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const GREEK = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", eta: "η", theta: "θ", lambda: "λ", mu: "μ", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", chi: "χ", omega: "ω", Delta: "Δ", Gamma: "Γ", Theta: "Θ", Lambda: "Λ", Sigma: "Σ", Phi: "Φ", Omega: "Ω", ell: "ℓ" };
const OPS = { cdot: "·", in: "∈", neq: "≠", oplus: "⊕", times: "×", le: "≤", leq: "≤", ge: "≥", geq: "≥", to: "→", mapsto: "↦", pm: "±", infty: "∞", approx: "≈", subseteq: "⊆", cup: "∪", cap: "∩", forall: "∀", exists: "∃", top: "⊤", bmod: "mod", "#": "#", "{": "{", "}": "}", lvert: "|", rvert: "|", lVert: "‖", rVert: "‖", vert: "|", Vert: "‖", langle: "⟨", rangle: "⟩", ldots: "…", dots: "…", cdots: "⋯" };
const SPACE = { ",": "0.1667em", ":": "0.2222em", ";": "0.2778em", quad: "1em", qquad: "2em", " ": "0.25em" };
const BIG = new Set(["sum", "prod"]);
const SIZES = new Set(["Bigl", "Bigr", "bigl", "bigr", "Big", "big", "left", "right"]);

export function tex(src, { display = true } = {}) {
  let i = 0;
  const peek = () => src[i];
  const skip = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const word = () => { const m = /^[A-Za-z]+|^./.exec(src.slice(i)); i += m[0].length; return m[0]; };
  // one argument: a {group} or a single token
  const arg = () => { skip(); if (peek() === "{") { i++; const r = list("}"); i++; return r; } return atom(); };
  const raw = () => { skip(); if (peek() !== "{") return word(); i++; let d = 1, s = ""; while (i < src.length) { const c = src[i++]; if (c === "{") d++; if (c === "}" && !--d) break; s += c; } return s; };
  const row = (xs) => (xs.length === 1 ? xs[0] : `<mrow>${xs.join("")}</mrow>`);
  function atom() {
    skip();
    const c = peek();
    if (c === undefined) return "";
    if (c === "{") { i++; const r = list("}"); i++; return r; }
    if (c === "\\") {
      i++; const w = word();
      if (w in SPACE) return `<mspace width="${SPACE[w]}"/>`;
      if (SIZES.has(w)) { skip(); const d = src[i] === "\\" ? (i++, word()) : src[i++]; return `<mo stretchy="true">${esc(OPS[d] ?? d)}</mo>`; }
      if (w === "frac" || w === "tfrac" || w === "dfrac") { const a = arg(), b = arg(); return `<mfrac${w === "tfrac" ? ' displaystyle="false"' : ""}>${a}${b}</mfrac>`; }
      if (w === "text" || w === "mathrm" || w === "operatorname") { const t = raw(); return w === "text" ? `<mtext>${esc(t)}</mtext>` : `<mi mathvariant="normal">${esc(t)}</mi>`; }
      if (w === "texttt" || w === "mathtt") return `<mi mathvariant="monospace">${esc(raw())}</mi>`;
      if (w === "mathbf") return `<mi mathvariant="bold">${esc(raw())}</mi>`;
      if (w === "hat" || w === "bar" || w === "tilde") return `<mover accent="true">${arg()}<mo>${{ hat: "^", bar: "‾", tilde: "~" }[w]}</mo></mover>`;
      if (w === "sqrt") return `<msqrt>${arg()}</msqrt>`;
      if (BIG.has(w)) return `<mo largeop="true" movablelimits="${display ? "false" : "true"}">${w === "sum" ? "∑" : "∏"}</mo>`;
      if (w in GREEK) return `<mi>${GREEK[w]}</mi>`;
      if (w in OPS) return /^[lr]?[vV]ert$|^[{}]$/.test(w) ? `<mo stretchy="false">${OPS[w]}</mo>` : `<mo>${esc(OPS[w])}</mo>`;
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
    while (i < src.length) {
      skip();
      if (src[i] === end) break;
      let base = atom(), sub = null, sup = null;
      for (;;) {
        skip();
        if (src[i] === "_" && sub === null) { i++; sub = arg(); }
        else if (src[i] === "^" && sup === null) { i++; sup = arg(); }
        else if (src[i] === "'" ) { i++; base = `<msup>${base}<mo>′</mo></msup>`; }
        else break;
      }
      const big = /largeop/.test(base) && display;
      if (sub !== null && sup !== null) base = big ? `<munderover>${base}${sub}${sup}</munderover>` : `<msubsup>${base}${sub}${sup}</msubsup>`;
      else if (sub !== null) base = big ? `<munder>${base}${sub}</munder>` : `<msub>${base}${sub}</msub>`;
      else if (sup !== null) base = `<msup>${base}${sup}</msup>`;
      out.push(base);
    }
    return row(out);
  }
  const body = list(undefined);
  return `<math${display ? ' display="block"' : ""}><semantics>${body}<annotation encoding="application/x-tex">${esc(src.trim())}</annotation></semantics></math>`;
}
