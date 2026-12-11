from fastwsp.make.data import from_rule
from fastwsp.know.read import RuleList, grade

t = from_rule("D5")
for text in ["if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0",
             "if x0 < 2: 1\nelif x1 >= 1: 2\nelse: 0",
             "else: 0"]:
    agreement, size = grade(RuleList(text, 3, 3), t.reference, t.domain)
    print(f"agreement {agreement}, size {size}:", text.replace("\n", "; "))
