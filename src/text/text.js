// Your text, through fastwsp: the home page's tool. One pipeline, run by the Worker (src/text/text-worker.js) on what
// a visitor pastes, and the same steps written as a program in Python, JavaScript and Rust (programs below), which
// tools/lab-check.mjs runs on the sample text: each must print the lines the Worker gives.
//
//   1. LEX-SPLIT    the text into sentences, by the splitter's rules, read as a value (fastwsp holds no language)
//   2. LEX-PORTER   each sentence into words, each word into its stem, by Porter's rules of 1980, read as a value
//   3. LEX-HASHING  each sentence's stems into signed slots, by the hashing trick
//   4. VEC-INT8     the slots held as int8 vectors, one a sentence, with one exact scale each: the array
//   5. RANK-BM25    the sentences ranked for the question, over the text's own vocabulary
//
// It touches no DOM, so Node can import it (lab-check does).

export const RULES = { splitter: "/text/lex-splitter.txt", porter: "/text/lex-porter-1980.txt" };
export const SLOTS = [64, 256, 1024];
export const TOP = 5;
// BM25 as Robertson & Zaragoza give it (2009, equation 3.15), the logarithm in base 2, the score at 2^-16
export const K1 = [6, 5], B = [3, 4], PLACES = 16;

export const SAMPLE = `A network is a list of weights. Write the weights by hand and the network computes what you wrote: AND, OR, parity, a table of rules. Grow it by a unit nobody listens to, and it computes the same function as before.

Exact arithmetic keeps every weight a fraction, so two machines always agree on it. Floating point rounds, and a rounded weight can flip a decision. A bound says how far the rounding can go.

Branch and bound splits the inputs into boxes and drops the boxes that cannot win. Each box gets an interval, and a box whose interval leaves no doubt is settled.`;
export const QUESTION = "Why do two machines agree on a weight?";

// the lines every language prints, from what the pipeline gave
export const lines = (r) => [
  `sentences ${r.sentences.length}, words ${r.words}, distinct stems ${r.distinct}`,
  `vectors ${r.sentences.length} of ${r.slots}, digest ${r.digest}`,
  `top ${r.top}: ${r.ranked.map(([i, s]) => `${i}:${s}`).join(" ") || "none"}`,
];

// The pipeline (BM25's k1 and b exact texts, the page's by default; the lab's reading room turns them). `step(code, fn)` runs each call into fastwsp, so a caller may time it and sample the module's memory
// between steps; what each step gave is returned whole. A text with no word is refused before any step.
export function run(fw, rules, { text, question, slots = 256, top = TOP, k1 = `${K1[0]}/${K1[1]}`, b = `${B[0]}/${B[1]}` }, step = (code, fn) => fn()) {
  const { lex, vec } = fw.ground, { Collection } = fw.measure.rank;
  const [splitter, porter] = step("read", () => [lex.Splitter.read(rules.splitter), lex.SuffixRules.read(rules.porter)]);
  const sentences = step("LEX-SPLIT", () => splitter.split(text).sentences());
  const stems = step("LEX-PORTER", () => sentences.map((s) => splitter.words(s).map((w) => porter.stem(w))));
  const words = stems.reduce((n, s) => n + s.length, 0), distinct = [...new Set(stems.flat())];
  if (!words) throw new Error("the text has no word in it");
  const rows = step("LEX-HASHING", () => stems.map((s) => lex.hashedCounts(s, slots)));
  const vectors = step("VEC-INT8", () => vec.Int8Vectors.fromSparse(slots, rows));
  const ranked = step("RANK-BM25", () => {
    const vocabulary = new lex.Vocabulary(distinct);
    const terms = stems.map((s) => s.map((w) => vocabulary.index(w)));
    const collection = new Collection();
    for (const t of terms) collection.add(t);
    const asked = [...new Set(splitter.words(question).map((w) => vocabulary.index(porter.stem(w))).filter((i) => i !== undefined))];
    const out = collection.rank(asked, terms, k1, b, PLACES, top).map(([i, s]) => [Number(i), String(s)]);
    vocabulary.free?.(); collection.free?.();
    return { asked: asked.map((i) => distinct[i]), out };
  });
  const r = {
    slots, top, sentences, stems, words, distinct: distinct.length, rows,
    codes: Int8Array.from(vectors.codes()), digest: vectors.digest(), bytes: vectors.bytes(),
    scales: sentences.map((_, i) => vectors.scale(i).map(String)), asked: ranked.asked, ranked: ranked.out,
  };
  splitter.free?.(); porter.free?.(); vectors.free?.();
  return r;
}

// ---------------------------------------------------------------- the same steps as a program, in each language
// Each reads lex-splitter.txt, lex-porter-1980.txt and text.txt from where it runs, and prints the three lines.
const pyStr = (s) => JSON.stringify(s);   // a JSON string is a Python string, for text with no lone surrogate
const jsStr = (s) => JSON.stringify(s);
const rsStr = (s) => `"${[...s].map((ch) => {
  const c = ch.codePointAt(0);
  return ch === "\\" ? "\\\\" : ch === '"' ? '\\"' : ch === "\n" ? "\\n" : ch === "\r" ? "\\r" : ch === "\t" ? "\\t" : c < 0x20 || c === 0x7f ? `\\u{${c.toString(16)}}` : ch;
}).join("")}"`;

export function programs({ question, slots = 256, top = TOP }) {
  const python = `from fractions import Fraction
from fastwsp.ground.lex import Splitter, SuffixRules, Vocabulary, hashed_counts
from fastwsp.ground.vec import Int8Vectors
from fastwsp.measure.rank import Collection

read = lambda name: open(name, encoding="utf-8").read()
splitter = Splitter.read(read("lex-splitter.txt"))
porter = SuffixRules.read(read("lex-porter-1980.txt"))
sentences = splitter.split(read("text.txt")).sentences()
stems = [[porter.stem(w) for w in splitter.words(s)] for s in sentences]
distinct = list(dict.fromkeys(w for s in stems for w in s))
print(f"sentences {len(sentences)}, words {sum(map(len, stems))}, distinct stems {len(distinct)}")

vectors = Int8Vectors.from_sparse(${slots}, [hashed_counts(s, ${slots}) for s in stems])
print(f"vectors {len(vectors)} of {vectors.dim}, digest {vectors.digest()}")

vocabulary = Vocabulary(distinct)
terms = [[vocabulary.index(w) for w in s] for s in stems]
collection = Collection()
for t in terms:
    collection.add(t)
asked = [vocabulary.index(porter.stem(w)) for w in splitter.words(${pyStr(question)})]
asked = list(dict.fromkeys(i for i in asked if i is not None))
ranked = collection.rank(asked, terms, Fraction(${K1[0]}, ${K1[1]}), Fraction(${B[0]}, ${B[1]}), ${PLACES}, ${top})
print(f"top ${top}: {' '.join(f'{i}:{s}' for i, s in ranked) or 'none'}")
`;
  const javascript = `import { readFileSync } from "node:fs";
import { ground, measure } from "@fastwsp/fastwsp";
const { Splitter, SuffixRules, Vocabulary, hashedCounts } = ground.lex;

const read = (name) => readFileSync(name, "utf8");
const splitter = Splitter.read(read("lex-splitter.txt"));
const porter = SuffixRules.read(read("lex-porter-1980.txt"));
const sentences = splitter.split(read("text.txt")).sentences();
const stems = sentences.map((s) => splitter.words(s).map((w) => porter.stem(w)));
const distinct = [...new Set(stems.flat())];
console.log(\`sentences \${sentences.length}, words \${stems.flat().length}, distinct stems \${distinct.length}\`);

const vectors = ground.vec.Int8Vectors.fromSparse(${slots}, stems.map((s) => hashedCounts(s, ${slots})));
console.log(\`vectors \${vectors.length} of \${vectors.dim}, digest \${vectors.digest()}\`);

const vocabulary = new Vocabulary(distinct);
const terms = stems.map((s) => s.map((w) => vocabulary.index(w)));
const collection = new measure.rank.Collection();
for (const t of terms) collection.add(t);
const asked = [...new Set(splitter.words(${jsStr(question)}).map((w) => vocabulary.index(porter.stem(w))).filter((i) => i !== undefined))];
const ranked = collection.rank(asked, terms, "${K1[0]}/${K1[1]}", "${B[0]}/${B[1]}", ${PLACES}, ${top});
console.log(\`top ${top}: \${ranked.map(([i, s]) => \`\${i}:\${s}\`).join(" ") || "none"}\`);
`;
  const rust = `use fastwsp::ground::lex::{hashed_counts, Splitter, SuffixRules, Vocabulary};
use fastwsp::ground::num::Rational;
use fastwsp::ground::vec::Int8Vectors;
use fastwsp::measure::rank::Collection;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let read = |name: &str| std::fs::read_to_string(name);
    let splitter = Splitter::read(&read("lex-splitter.txt")?)?;
    let porter = SuffixRules::read(&read("lex-porter-1980.txt")?)?;
    let text = read("text.txt")?;
    let pieces = splitter.split(&text);
    let sentences = pieces.sentences();
    let stems: Vec<Vec<String>> = sentences
        .iter()
        .map(|s| splitter.words(s).iter().map(|w| porter.stem(w)).collect())
        .collect();
    let mut distinct: Vec<String> = Vec::new();
    for w in stems.iter().flatten() {
        if !distinct.contains(w) {
            distinct.push(w.clone());
        }
    }
    let words: usize = stems.iter().map(|s| s.len()).sum();
    let (n, d) = (sentences.len(), distinct.len());
    println!("sentences {n}, words {words}, distinct stems {d}");

    let rows = stems
        .iter()
        .map(|s| hashed_counts(s, ${slots}, true))
        .collect::<Result<Vec<_>, _>>()?;
    let vectors = Int8Vectors::from_sparse(${slots}, &rows)?;
    let (n, dim, digest) = (vectors.len(), vectors.dim(), vectors.digest());
    println!("vectors {n} of {dim}, digest {digest}");

    let vocabulary = Vocabulary::new(distinct)?;
    let terms: Vec<Vec<usize>> = stems
        .iter()
        .map(|s| s.iter().filter_map(|w| vocabulary.index(w)).collect())
        .collect();
    let mut collection = Collection::new();
    for t in &terms {
        collection.add(t)?;
    }
    let mut asked: Vec<usize> = Vec::new();
    for w in splitter.words(${rsStr(question)}) {
        if let Some(i) = vocabulary.index(&porter.stem(&w)) {
            if !asked.contains(&i) {
                asked.push(i);
            }
        }
    }
    let ranked = collection.rank(
        &asked,
        &terms,
        Rational::new(${K1[0]}, ${K1[1]})?,
        Rational::new(${B[0]}, ${B[1]})?,
        ${PLACES},
        ${top},
    )?;
    let shown: Vec<String> = ranked.iter().map(|(i, s)| format!("{i}:{s}")).collect();
    let shown = match shown.is_empty() {
        true => "none".to_string(),
        false => shown.join(" "),
    };
    println!("top ${top}: {shown}");
    Ok(())
}
`;
  return { python, javascript, rust };
}
