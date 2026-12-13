import { know, make } from "@fastwsp/fastwsp";
const { general, grade, smallest } = know.read;

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const reading = general(hot, t.domain);
console.log("hot unit 3, read:");
console.log(String(reading));
const [agreement, size] = grade(reading, hot, t.domain);
console.log(`agreement ${agreement}, size ${size}`);

const [lower, best, exact] = smallest(t.reference, t.domain, 1, 4);
console.log(`D5, smallest with weights in -1..1: size ${lower},`, exact ? "proved" : "not proved");
console.log(String(best));
