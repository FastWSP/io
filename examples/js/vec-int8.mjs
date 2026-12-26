import { ground } from "@fastwsp/fastwsp";
const { Int8Vectors } = ground.vec;
const list = (a) => `[${Array.from(a, (x) => (x === null ? "None" : String(x))).join(", ")}]`;
const about = (q) => {
  const [n, d = 1n] = String(q).split("/").map(BigInt);
  return (Number((n * 10n ** 12n) / d) / 1e12).toFixed(6);
};

// three vectors of 4 dimensions as int8 codes, each with one dyadic scale m * 2^e
// whose 127 times holds its peak
const values = [0.5, -1.25, 3.0, 0.1, 1.0, -2.5, 6.0, 0.2, -3.0, 0.0, 1.5, 2.0];
const v = Int8Vectors.fromF64(4, new Float64Array(values));
console.log(`${v.length} vectors of ${v.dim}: codes ${list(v.codes())}`);
for (let i = 0; i < v.length; i++) {
  const [m, e] = v.scale(i);
  console.log(`  vector ${i}: codes ${list(v.row(i))}, scale ${m} * 2^${e}`);
}

// between two vectors, exact: the codes' dot product, their cosine, and the similarity
// with its bound, so the dot product of the vectors read
// (0.5 * 1 + 1.25 * 2.5 + 3 * 6 + 0.1 * 0.2 = 21.645) lies within the bound
const [s, b] = [v.similarity(0, v, 1), v.bound(0, v, 1)];
console.log(`codes dot ${v.codeDot(0, v, 1)}; similarity ${about(s)} within ${about(b)}`);
console.log("cosines of vector 0, at 16 places:", list(v.cosines(0, v, 16)));

// the hashing trick's counts, sparsely: only the pairs cross,
// and a vector of zeros has no cosine
const sparse = Int8Vectors.fromSparse(6, [[[0, 2], [3, -1]], [[1, 1]], []]);
const cos = list(sparse.cosines(0, sparse, 16));
console.log(`from pairs: ${list(sparse.codes())} cosines ${cos}`);
const back = Int8Vectors.read(v.bytes()).digest() === v.digest() ? "yes" : "no";
console.log(
  `${v.bytes().length} bytes, digest ${v.digest().slice(0, 16)}..., ` +
    `read back the same: ${back}`,
);
