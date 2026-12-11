import { ground, make } from "@fastwsp/fastwsp";
const { apply, diff } = ground.edit;

const healthy = make.data.fromRule("D5").reference;
const faulty = make.fault.plant(healthy, "output_bias", { row: 1 });
console.log("fault:", String(diff(healthy, faulty)));
const repair = diff(faulty, healthy);
console.log("repair:", String(repair));
console.log("statements", repair.length, "repaired", apply(faulty, repair).equals(healthy));
