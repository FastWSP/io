from fastwsp.ground.net import decide
from fastwsp.make.data import from_rule
from fastwsp.make.grow import add_silent_input

d5 = from_rule("D5")
grown = add_silent_input(d5.reference)
print("widths", "-".join(map(str, d5.reference.widths)), "->", "-".join(map(str, grown.widths)))
print("weights:", len(d5.reference.weights()), "->", len(grown.weights()))
for extra in (0, 5, -3):
    same = sum(decide(grown, [*x, extra]) == decide(d5.reference, x) for x, _ in d5.points)
    print(f"the new input at {extra}: {same} of {len(d5.points)} decisions the same")
