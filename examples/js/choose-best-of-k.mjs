import { ground, make, measure, search } from "@fastwsp/fastwsp";
const { Host, Budget } = measure.oracle;
const { render } = ground.text;

const t = make.data.fromRule("D5");
const host = new Host(t, make.data.split(t, 20261204), new Budget(0));
const candidates = [
  "not a network",
  "arch 3-6-3-3 relu relu linear",
  render(make.fault.plant(t.reference, "hot_unit", { unit: 3 })),
  render(make.fault.plant(t.reference, "output_bias", { row: 0 })),
];
console.log("kept", search.choose.pick(host, candidates));
console.log("kept", search.choose.pick(host, [...candidates, render(t.reference)]));
console.log("kept", search.choose.pick(host, candidates.slice(0, 1)));
console.log("calls", host.calls);
