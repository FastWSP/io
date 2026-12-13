import { ground, make } from "@fastwsp/fastwsp";
const { decide } = ground.net;

// a thermostat on t in 0..9: t < 3 heats (1), t > 6 cools (2), otherwise off (0)
const rules = [[[[[1], "<", 3]], 1], [[[[1], ">", 6]], 2]];
const t = [...Array(10).keys()];
const weighted = make.build.compileRules(rules, 0, 3, [t]);
const layered = make.build.compileRules(rules, 0, 3, [t], "layered");
console.log(ground.text.render(weighted));
console.log("weighted on t = 0..9:", ...t.map((v) => decide(weighted, [v])));
console.log("layered  on t = 0..9:", ...t.map((v) => decide(layered, [v])));
