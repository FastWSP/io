// A rule list the reader writes, read into the form fastwsp's rule compiler takes (make.build.compileRules), and decided
// by the list itself, without fastwsp, so the page can hold the compiled network to the list at every point.
//
// One rule a line: comparisons joined by "and", an arrow, and the action, a whole number from 0 to 3. A comparison is a
// sum of whole multiples of x1 and x2, one of < <= > >= = (or ==), and a whole number:
//   x1 + x2 < 8 -> 1
//   2 x1 - x2 >= 3 and x2 < 12 -> 2
//   otherwise 0
// "otherwise" (or "else") names the default, 0 when no line names it. The first rule whose comparisons all hold
// answers; the default answers where none does. Blank lines and lines starting with # are skipped.
export const INPUTS = 2, TOP = 15, ACTIONS = 4, MOST = 8;
export const SAMPLE = `x1 + x2 < 8 -> 1
x1 - x2 > 6 -> 2
x2 >= 12 and x1 >= 4 -> 3
otherwise 0`;

const OPS = { "<": "<", "<=": "<=", ">": ">", ">=": ">=", "=": "==", "==": "==" };
const whole = (s, what) => {
  if (!/^[+-]?\d+$/.test(s)) throw new Error(`${what} "${s}" is not a whole number`);
  const v = Number(s);
  if (!Number.isSafeInteger(v) || Math.abs(v) > 1e6) throw new Error(`${what} ${s} is past a million`);
  return v;
};

// "2 x1 - x2" → [2, -1]
function side(text, line) {
  const a = Array(INPUTS).fill(0);
  const s = text.replace(/\s+/g, "").replace(/\*/g, "");
  if (!s) throw new Error(`line ${line}: a comparison has nothing before its sign`);
  const terms = s.match(/[+-]?[^+-]+/g) || [];
  if (terms.join("") !== s) throw new Error(`line ${line}: "${text.trim()}" is not a sum of multiples of x1 and x2`);
  for (const t of terms) {
    const m = /^([+-]?)(\d*)x([12])$/.exec(t);
    if (!m) throw new Error(`line ${line}: "${t}" is not a whole multiple of x1 or x2`);
    const k = Number(m[3]) - 1, c = m[2] === "" ? 1 : whole(m[2], `line ${line}: the multiple`);
    a[k] += m[1] === "-" ? -c : c;
  }
  return a;
}

// the list read: { rules: [[[[coefficients, op, c], …], action], …], def, texts }, each rule's line in texts, or a
// thrown Error naming the line
export function parse(text) {
  const rules = [], texts = [];
  let def = null;
  text.split("\n").forEach((raw, i) => {
    const line = i + 1, s = raw.trim();
    if (!s || s.startsWith("#")) return;
    const other = /^(?:otherwise|else)\s*(?:->|→)?\s*(\S+)$/i.exec(s);
    if (other) {
      if (def !== null) throw new Error(`line ${line}: the default is named twice`);
      def = action(other[1], line);
      return;
    }
    const arrow = s.split(/->|→/);
    if (arrow.length !== 2) throw new Error(`line ${line}: a rule is comparisons, an arrow -> and an action`);
    const when = arrow[0].split(/\band\b|&&|∧/i).map((c) => c.trim());
    const cmps = when.map((c) => {
      const m = /^(.*?)(<=|>=|==|<|>|=)(.*)$/.exec(c);
      if (!m || /^[<>=!]/.test(m[3].trim())) throw new Error(`line ${line}: "${c}" has none of < <= > >= = between its two sides`);
      return [side(m[1], line), OPS[m[2]], whole(m[3].trim(), `line ${line}: the right-hand side`)];
    });
    rules.push([cmps, action(arrow[1].trim(), line)]);
    texts.push(s);
  });
  if (!rules.length) throw new Error("there is no rule: write one a line, as x1 + x2 < 8 -> 1");
  if (rules.length > MOST) throw new Error(`${rules.length} rules; this page draws at most ${MOST}`);
  return { rules, def: def ?? 0, texts };
}

function action(s, line) {
  const v = whole(s, `line ${line}: the action`);
  if (v < 0 || v >= ACTIONS) throw new Error(`line ${line}: the action ${v} is not one of 0 to ${ACTIONS - 1}`);
  return v;
}

const holds = ([a, op, c], x) => {
  const v = a.reduce((s, w, i) => s + w * x[i], 0);
  return op === "<" ? v < c : op === "<=" ? v <= c : op === ">" ? v > c : op === ">=" ? v >= c : v === c;
};

// the rule that answers at x, the first whose comparisons all hold, or -1 where none does; and the list's answer there
export const which = ({ rules }, x) => rules.findIndex(([cmps]) => cmps.every((c) => holds(c, x)));
export const answer = (list, x) => { const i = which(list, x); return i < 0 ? list.def : list.rules[i][1]; };

// the square's points, the first input fastest, as the worker decides them
export const POINTS = Array.from({ length: (TOP + 1) ** 2 }, (_, k) => [k % (TOP + 1), Math.floor(k / (TOP + 1))]);
