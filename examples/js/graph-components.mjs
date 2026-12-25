import { ground } from "@fastwsp/fastwsp";
const { Components, ComponentsFold, Rows, components, componentsCheck } = ground.graph;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a hamlet after a night of snow: eight places, and each path cleared is reported by the
// place it starts from, with the hours of shovelling it took, which the parts never read
const places = ["mill", "chapel", "forge", "inn", "school", "bakery", "dairy", "well"];
const at = new Map(places.map((name, i) => [name, i]));
const cleared = [
  ["forge", "mill", 3], ["chapel", "inn", 2], ["school", "forge", 1], ["well", "inn", 4],
  ["dairy", "bakery", 2], ["mill", "school", 5], ["bakery", "dairy", 1],
];
const ends = (k) => cleared.map((path) => at.get(path[k]));
const hours = cleared.map((path) => path[2]);
const rows = new Rows(places.length, ends(0), ends(1), hours);

// each place with the least place of its part, the place its parent path leads to, and its
// depth: the path of parents is a tree, rooted at the part's least place
const parts = components(rows);
const [labels, parents, depths] = [parts.labels(), parts.parents(), parts.depths()];
console.log(`${parts.count()} parts among ${parts.nodes()} places:`);
for (const [v, name] of places.entries()) {
  const root = parents[v] === v;
  const how = root ? "its root" : `by ${places[parents[v]]}, depth ${depths[v]}`;
  console.log(`  ${name}: the part of ${places[labels[v]]}, ${how}`);
}

// two wardens hear the reports, the morning's and the afternoon's, each knowing only their
// own: a push says whether the path joined two parts, and one between places already
// joined is not kept
const fold = (reports) => {
  const f = new ComponentsFold(places.length);
  const said = reports.map(([u, v]) => `${u}-${v} ${f.push(at.get(u), at.get(v))}`);
  return [f, said];
};
const [morning, early] = fold(cleared.slice(0, 4));
const [afternoon, late] = fold(cleared.slice(4));
console.log(`the morning: ${early.join(", ")}`);
console.log(`the afternoon: ${late.join(", ")}`);
// merged in either order, the parts of the whole day: the same labels, though each fold
// keeps the witness of the order it heard the paths in, and the check passes it
const [both, other] = [new ComponentsFold(places.length), new ComponentsFold(places.length)];
both.merge(morning);
both.merge(afternoon);
other.merge(afternoon);
other.merge(morning);
const [day, day2] = [both.finish(), other.finish()];
const labelled = (c) => c.labels().join(" ");
const same = labelled(day) === labelled(parts) && labelled(day2) === labelled(parts);
const held = refusal(() => componentsCheck(rows, day));
const n = both.count();
console.log(`merged, ${n} parts; either order the day's labels: ${same}, checked: ${held}`);

// the bytes: a line filled to a multiple of 8, then the labels, parents and depths as u32
const bytes = parts.bytes();
const head = new TextDecoder().decode(bytes.subarray(0, 24)).trimEnd();
console.log(`${bytes.length} bytes, "${head}", digest ${parts.digest().slice(0, 16)}`);

// the check reads the rows and the three lists and nothing else; any true witness passes,
// so school hung under forge, at depth 2, passes as well as under mill
const forged = (label, parent, depth) => {
  const [l, p, d] = [labels, parents, depths].map((list) => Uint32Array.from(list));
  for (const [list, change] of [[l, label], [p, parent], [d, depth]]) {
    for (const [name, value] of change) list[at.get(name)] = value;
  }
  return Components.fromParts(l, p, d);
};
const byForge = forged([], [["school", at.get("forge")]], [["school", 2]]);
const asIs = refusal(() => componentsCheck(rows, parts));
const another = refusal(() => componentsCheck(rows, byForge));
console.log(`checked: ${asIs}; school by forge: ${another}`);
// the dairy's part named by the dairy, and the well hung under the chapel with no path
const named = [["bakery", at.get("dairy")], ["dairy", at.get("dairy")]];
const byDairy = forged(named, named, [["bakery", 1], ["dairy", 0]]);
const noPath = forged([], [["well", at.get("chapel")]], [["well", 1]]);
console.log(`named by the dairy: ${refusal(() => componentsCheck(rows, byDairy))}`);
console.log(`the well by the chapel: ${refusal(() => componentsCheck(rows, noPath))}`);
// a ninth place, past the eight, refused, and the fold as it was
const before = morning.count();
const ninth = refusal(() => morning.push(at.get("mill"), places.length));
console.log(`a path to a ninth place: ${ninth}`);
const after = morning.count();
console.log(`  the morning still ${after} parts, as before: ${after === before}`);
for (const value of [rows, parts, morning, afternoon, both, other, day, day2]) value.free();
for (const value of [byForge, byDairy, noPath]) value.free();
