import { measure } from "@fastwsp/fastwsp";
const { Collection } = measure.rank;

const vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"];
const documents = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1], [3, 4], [3, 5, 5], [4, 5, 3], [5, 4]];

// the collection is a fold of its counts: documents, their summed length, and the documents holding each term
const collection = new Collection();
for (const d of documents) collection.add(d);
console.log(`${collection.documents} documents, ${collection.length} tokens, ${collection.terms} terms; 'goal' in ${collection.containing(0)}`);

// Robertson & Zaragoza (2009), equation 3.15: k1 = 6/5, b = 3/4, the logarithm in base 2 at 16 places;
// a score lies within 3 units a query term below the real one, the same on every platform
const query = [0, 4]; // goal, oven
for (const [i, score] of collection.rank(query, documents, "6/5", "3/4", 16, 3)) {
  console.log(`  document ${i} (${documents[i].map((t) => vocabulary[t]).join(" ")}): ${score}, about ${(Number(score) / 2 ** 16).toFixed(4)}`);
}

// counted in two places and merged: the same collection
const [here, there] = [new Collection(), new Collection()];
for (const d of documents.slice(0, 3)) here.add(d);
for (const d of documents.slice(3)) there.add(d);
here.merge(there);
console.log("merged:", here.equals(collection) ? "the same collection" : "different");
