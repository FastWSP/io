import { measure } from "@fastwsp/fastwsp";
const { precisionAtK } = measure.rank;

// Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
const gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
// each P@k exact; places past the ranking hold nothing relevant
for (const k of [1, 4, 5, 10, 20]) console.log(`P@${k} = ${precisionAtK(gains, k)}`);
