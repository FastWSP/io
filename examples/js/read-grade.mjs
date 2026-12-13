import { know, make } from "@fastwsp/fastwsp";
const { RuleList, grade } = know.read;

const t = make.data.fromRule("D5");
for (const text of ["if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0",
                    "if x0 < 2: 1\nelif x1 >= 1: 2\nelse: 0",
                    "else: 0"]) {
  const [agreement, size] = grade(new RuleList(text, 3, 3), t.reference, t.domain);
  console.log(`agreement ${agreement}, size ${size}:`, text.replaceAll("\n", "; "));
}
