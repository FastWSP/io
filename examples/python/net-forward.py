from fastwsp.ground.net import decide, forward
from fastwsp.ground.text import parse
from fastwsp.make.data import from_rule

d5 = from_rule("D5")
for x in [[3, 1, 1], [1, 1, 1], [3, 0, 1]]:
    y = forward(d5.reference, x)
    print(*x, "->", *y, d5.classes[decide(d5.reference, x)])

tie = parse("arch 1-2 linear\nL1.W[:, :] = [1, 1]")
print(*forward(tie, [3]), "->", decide(tie, [3]))
