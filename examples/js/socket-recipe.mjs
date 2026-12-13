import { make, host, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const task = host.task.Task.write(t, [t.features, t.classes], "arch 3-6-3-3 relu relu linear", 57, 0);
const rule = String.raw`if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0`;
const d5 = new make.build.Recipe(`compile_rules("${rule}", 3, [[0, 7], [0, 7], [0, 7]])`);
console.log(`${d5.name}, ${d5.length} characters`);

// a recipe is answered as { recipe }
let out = new Session("recipe", task, t, parts, new Budget(0)).submit({ recipe: d5 });
const [right, used, within] = out.verdict;
console.log(`${out.form} -> right ${right}, used ${used}, within ${within}`);
out = new Session("recipe", task, t, parts, new Budget(0)).submit(String(t.reference));
const [tag, reasons] = out.verdict;
console.log(`${out.form} -> ${tag}: ${reasons.join(", ")}`);
