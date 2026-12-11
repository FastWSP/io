from fastwsp import GrammarError
from fastwsp.ground.edit import Edit, apply
from fastwsp.ground.text import parse, render

net = parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]")
edit = Edit("L1.W[:, :] *= 3\nL1.W[0, 1] -= 1\nL1.b[0] = 1/2")
print(len(edit), "statements")
print(render(apply(net, edit)))

try:
    apply(net, "L1.W[0, 2] = 1\nL2.b[0] = 0")
except GrammarError as e:
    for line, reason in e.errors:
        print(f"line {line}: {reason}")
