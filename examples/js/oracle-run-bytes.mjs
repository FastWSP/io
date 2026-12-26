import { make, measure, search } from "@fastwsp/fastwsp";
const { Budget, Host, Run } = measure.oracle;

const text = (bytes) => new TextDecoder().decode(bytes);
const changed = (bytes, from, to) => new TextEncoder().encode(text(bytes).replace(from, to));
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const host = new Host(t, make.data.split(t, 20261204), new Budget(25));
const run = search.arm.randomSearch(host, hot, 2, 0);
const b = run.bytes();
console.log(text(b).split("\n").slice(0, 14).join("\n"));
console.log(`${b.length} bytes, sha256 ${run.digest()}`);
const back = Run.read(b);
const again = same(back.bytes(), b) ? "yes" : "no";
console.log(
  `read back: calls ${back.calls}, reported ${back.reported}, the same bytes: ${again}`,
);

try {
  Run.read(changed(b, "reported 5\n41/65", "reported 6\n82/130"));
} catch (e) {
  console.log("82/130 for 41/65:", e.name, e.message);
}
const other = Run.read(changed(b, "reported 5\n41/65", "reported 5\n41/64"));
const another = other.digest() !== run.digest() ? "yes" : "no";
console.log("41/64 for 41/65 reads, as another run:", another);
