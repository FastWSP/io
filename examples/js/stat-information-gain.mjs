import { measure } from "@fastwsp/fastwsp";
const { choose, informationGain } = measure.stat;

// Quinlan (1986), Table 1: 14 Saturday mornings, 9 of class P and 5 of class N; each value's row its (P, N) counts
const table = [["outlook", [[2, 3], [4, 0], [3, 2]]], ["temperature", [[2, 2], [4, 2], [3, 1]]],
               ["humidity", [[3, 4], [6, 1]]], ["windy", [[6, 2], [3, 3]]],
               ["outlook, its values in another order", [[4, 0], [3, 2], [2, 3]]]];
const gains = table.map(([, rows]) => informationGain(rows));
console.log(`the class before any question: ${gains[0].prior} bits`);
table.forEach(([name], i) => console.log(`${name}: gain ${gains[i].gain} bits`)); // an interval that holds the true gain
const best = choose(gains).best; // compared exactly, so a tie is found, and given whole
console.log(`the largest gain: ${best.map((i) => table[i][0]).join(", and ")}`);
