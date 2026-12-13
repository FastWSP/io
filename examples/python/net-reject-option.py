from fastwsp.ground.net import decide, decide_or_abstain, decide_or_abstain_among, forward
from fastwsp.ground.text import parse
from fastwsp.make.data import from_rule

d5 = from_rule("D5")
for x in [[3, 1, 1], [1, 1, 1], [3, 0, 1]]:
    y = forward(d5.reference, x)
    said = []
    for margin in (0, 2):
        c = decide_or_abstain(d5.reference, x, margin)
        said.append("abstains" if c is None else d5.classes[c])
    print(*x, "->", *y, f"| margin 0: {said[0]} | margin 2: {said[1]}")

# where delivering is not allowed: the decision among the outputs that are
x = [3, 1, 1]
for legal in ([0, 1], [0], []):
    said = []
    for margin in (0, 2):
        c = decide_or_abstain_among(d5.reference, x, legal, margin)
        said.append("abstains" if c is None else d5.classes[c])
    among = " ".join(d5.classes[i] for i in legal) or "none"
    print("among", among, "at", *x, f"| margin 0: {said[0]} | margin 2: {said[1]}")

tie = parse("arch 1-2 linear\nL1.W[:, :] = [1, 1]")
c = decide_or_abstain(tie, [3], 0)
print(*forward(tie, [3]), "-> decide says", decide(tie, [3]), "| margin 0:", "abstains" if c is None else c)

try:
    decide_or_abstain(tie, [3], -1)
except Exception as e:
    print(type(e).__name__, e)
try:
    decide_or_abstain_among(tie, [3], [1, 1], 0)
except Exception as e:
    print(type(e).__name__, e)
