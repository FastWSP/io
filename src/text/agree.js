// Two coders, one set of items: the home page's third tool. A visitor pastes two columns of labels, the categories two
// people put the same items in, and fastwsp gives their agreement beyond chance, Cohen's kappa and Scott's pi, as
// exact fractions (STAT-COHEN-KAPPA, STAT-SCOTT-PI). One reading of the paste, run by the Worker
// (src/text/agree-worker.js), and the same count written as a program in Python, JavaScript and Rust (programs below),
// which tools/lab-check.mjs runs on the sample: each must print the lines the Worker gives.
//
// The page reads a paste leniently (a tab, a comma, a semicolon or spaces between the two labels; quotes and spaces
// round a label dropped) and hands the programs the labels as it read them, in labels.tsv: a first line naming the
// coders, then an item a line, its two labels split by a tab. A category's number is the order its label first
// appears in, reading the items in turn, the first coder's label before the second's.
//
// It touches no DOM, so Node can import it (lab-check does).

export const MOST = 1000;   // categories: past this, the paste is not two columns of labels

// a made-up sample: two people sorting forty messages, each into one of four kinds
const CELLS = [
  ["bug", "bug", 10], ["bug", "question", 2], ["bug", "request", 1],
  ["question", "bug", 1], ["question", "question", 9], ["question", "request", 2],
  ["praise", "question", 1], ["praise", "praise", 6],
  ["request", "bug", 1], ["request", "question", 2], ["request", "request", 5],
];
const dealt = (() => {
  const items = CELLS.flatMap(([a, b, n]) => Array(n).fill(`${a}\t${b}`));
  let s = 1960;
  for (let i = items.length - 1; i > 0; i--) {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    const j = s % (i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
})();
export const SAMPLE = `Ana\tBo\n${dealt.join("\n")}\n`;

// one label as the programs will read it: quotes and spaces round it dropped, any run of spaces inside one space
const clean = (s) => s.trim().replace(/^"(.*)"$/s, "$1").replace(/\s+/g, " ").trim();
const split = (line) => {
  for (const sep of ["\t", ",", ";"]) if (line.includes(sep)) return line.split(sep);
  return line.trim().split(/\s+/);
};

// the paste, read: the coders' names (from the first line when `named`), the items as pairs of labels, and the lines
// that held no two labels
export function read(text, { named = true } = {}) {
  const lines = text.split(/\r\n|\r|\n/).filter((l) => l.trim());
  const head = named && lines.length ? split(lines.shift()).map(clean) : [];
  const coders = [head[0] || "first", head[1] || "second"];
  const items = [];
  let skipped = 0;
  for (const line of lines) {
    const [a = "", b = ""] = split(line).map(clean);
    if (a && b) items.push([a, b]); else skipped++;
  }
  return { coders, items, skipped };
}

// labels.tsv, which the programs read: the names, then an item a line
export const tsv = ({ coders, items }) => `${coders.map(clean).join("\t")}\n${items.map((p) => p.join("\t")).join("\n")}\n`;

// the count: each category numbered in the order it first appears, the confusion table, and fastwsp's kappa and pi,
// folded cell by cell, so its memory is in the categories and never in the items
export function run(fw, { items }) {
  const names = [], number = new Map();
  const at = (l) => {
    if (!number.has(l)) {
      if (names.length === MOST) throw new Error(`more than ${MOST.toLocaleString("en")} different labels: is this two columns of labels?`);
      number.set(l, names.length); names.push(l);
    }
    return number.get(l);
  };
  const cells = new Map();
  for (const [a, b] of items) { const i = at(a), j = at(b), key = i * MOST + j; cells.set(key, (cells.get(key) || 0) + 1); }
  if (!items.length) throw new Error("no item with two labels");
  if (names.length < 2) throw new Error(`every item is “${names[0]}” to both people: agreement beyond chance needs two kinds`);
  const { InterCoderFold } = fw.measure.stat;
  const fold = new InterCoderFold(names.length);
  try {
    for (const [key, n] of cells) fold.addCount(Math.floor(key / MOST), key % MOST, n);
    const t = fold.result();
    const r = { names, items: Number(t.items), agreed: Number(t.agreed), observed: t.observed, cohenExpected: t.cohenExpected, kappa: t.cohenKappa, scottExpected: t.scottExpected, pi: t.scottPi };
    r.table = names.map((_, i) => names.map((_, j) => cells.get(i * MOST + j) || 0));
    t.free();
    return r;
  } finally {
    fold.free();
  }
}

// the lines every language prints
export const lines = (r) => [
  `${r.items} items, ${r.agreed} agreed, ${r.names.length} categories: ${r.names.join(", ")}`,
  `observed ${r.observed}`,
  `kappa ${r.kappa} (chance ${r.cohenExpected})`,
  `pi ${r.pi} (chance ${r.scottExpected})`,
];

// the program in each language: the same for any labels, since they come from labels.tsv
export function programs() {
  const python = `from fastwsp.measure.stat import inter_coder

text = open("labels.tsv", encoding="utf-8").read()
rows = [line.split("\\t") for line in text.split("\\n")[1:] if line]   # the first line names the coders
names = list(dict.fromkeys(label for row in rows for label in row))
first = [names.index(a) for a, b in rows]
second = [names.index(b) for a, b in rows]

t = inter_coder(first, second, len(names))
print(f"{t.items} items, {t.agreed} agreed, {len(names)} categories: {', '.join(names)}")
print(f"observed {t.observed}")
print(f"kappa {t.cohen_kappa} (chance {t.cohen_expected})")
print(f"pi {t.scott_pi} (chance {t.scott_expected})")
`;
  const javascript = `import { readFileSync } from "node:fs";
import { measure } from "@fastwsp/fastwsp";

const text = readFileSync("labels.tsv", "utf8");
const rows = text.split("\\n").slice(1).filter((line) => line).map((line) => line.split("\\t"));   // the first line names the coders
const names = [...new Set(rows.flat())];
const first = rows.map(([a]) => names.indexOf(a));
const second = rows.map(([, b]) => names.indexOf(b));

const t = measure.stat.interCoder(first, second, names.length);
console.log(\`\${t.items} items, \${t.agreed} agreed, \${names.length} categories: \${names.join(", ")}\`);
console.log(\`observed \${t.observed}\`);
console.log(\`kappa \${t.cohenKappa} (chance \${t.cohenExpected})\`);
console.log(\`pi \${t.scottPi} (chance \${t.scottExpected})\`);
`;
  const rust = `use fastwsp::measure::stat::inter_coder;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let text = std::fs::read_to_string("labels.tsv")?;
    // the first line names the coders
    let rows: Vec<Vec<&str>> = text
        .split('\\n')
        .skip(1)
        .filter(|line| !line.is_empty())
        .map(|line| line.split('\\t').collect())
        .collect();
    let mut names: Vec<&str> = Vec::new();
    for label in rows.iter().flatten() {
        if !names.contains(label) {
            names.push(label);
        }
    }
    let number = |label: &str| names.iter().position(|n| *n == label).unwrap();
    let first: Vec<usize> = rows.iter().map(|r| number(r[0])).collect();
    let second: Vec<usize> = rows.iter().map(|r| number(r[1])).collect();

    let t = inter_coder(&first, &second, names.len())?;
    let k = names.len();
    println!("{} items, {} agreed, {k} categories: {}", t.items, t.agreed, names.join(", "));
    println!("observed {}", t.observed);
    println!("kappa {} (chance {})", t.cohen_kappa, t.cohen_expected);
    println!("pi {} (chance {})", t.scott_pi, t.scott_expected);
    Ok(())
}
`;
  return { python, javascript, rust };
}
