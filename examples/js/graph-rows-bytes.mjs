import { ground } from "@fastwsp/fastwsp";
const { Rows, rowsDigest, rowsRead, rowsRecord } = ground.graph;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// how often each of four players passed the ball to another in a game, given in no order
// as (from, to, times): Dee passed to no one
const players = ["Ann", "Ben", "Cy", "Dee"];
const passes = [[0, 2, 5], [0, 1, 3], [2, 1, 6], [1, 3, 4], [0, 3, 1], [1, 0, 2], [2, 0, 1]];
const [from, to, times] = [0, 1, 2].map((k) => passes.map((pass) => pass[k]));
const rows = new Rows(players.length, from, to, times);
const nodes = players.map((name, node) => `${node} ${name}`).join(", ");
const edges = `${rows.edges} edges, each a player's passes to another`;
console.log(`${rows.nodes} nodes, ${nodes}; ${edges}`);

// the record's fields: record rows; nodes; then one row a node, node 0 first, each edge as
// <target> <weight>, ascending by target and joined by spaces; Dee's is empty
const record = rowsRecord(rows);
const text = new TextDecoder().decode(record);
// a ledger field is a name, a space, its value's length in bytes, a line feed, the value
// and a line feed; no value here holds one, so the lines pair up: name and length, value
const lines = text.split("\n");
console.log(`the record, ${record.length} bytes, a field a line, a line feed written \\n:`);
for (let i = 0; i + 1 < lines.length; i += 2) {
  console.log(`  ${lines[i]}\\n${lines[i + 1]}\\n`);
}

// the digest is the record's SHA-256, in hex; read back, the record gives the same rows
const digest = rowsDigest(rows);
const back = rowsRead(record);
const same = back.equals(rows) && rowsDigest(back) === digest;
console.log(`digest ${digest.slice(0, 16)}, read back the same rows: ${same}`);
// the totals and the shares are not written: the rows read work them out from the weights
const [targets, weights] = back.row(0);
const passed = [...targets].map((v, i) => `${players[v]} ${weights[i]}`).join(", ");
const total = `${back.total(0)} in all, ${back.share(0, 2)} to Cy`;
console.log(`read back, Ann passed to ${passed}: ${total}`);

// 34 bytes that name 4294967295 nodes and hold no row: the row fields are counted, and
// each row judged, before the rows are built, so nothing of that size is asked for
const utf8 = new TextEncoder();
const short = utf8.encode("record 4\nrows\nnodes 10\n4294967295\n");
const unbuilt = refusal(() => rowsRead(short));
console.log(`${short.length} bytes: ${unbuilt}`);
// each row is judged as it is read: Ben's 4 passes to Dee forged as 4 to a fifth, node 4
const forged = utf8.encode(text.replace("0 2 3 4", "0 2 4 4"));
const toFifth = refusal(() => rowsRead(forged));
console.log(`Ben to node 4: ${toFifth}`);
// last, the rows read are written again and compared: 4 nodes spelt 04 do not write back
const spelt = utf8.encode(text.replace("nodes 1\n4\n", "nodes 2\n04\n"));
const respelt = refusal(() => rowsRead(spelt));
console.log(`nodes spelt 04: ${respelt}`);
for (const value of [rows, back]) value.free();
