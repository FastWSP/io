from fastwsp.make.data import from_rule, split
from fastwsp.make.grow import add_silent_unit
from fastwsp.ground.edit import apply
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
host = Host(t, split(t, 20261204), Budget(1))
bigger = add_silent_unit(t.reference, "L2", [1, -2, 3, 0, -1, 2], -3)
for label, candidate in [("not a network", "not a network"),
                         ("a weight of 10^7", apply(t.reference, "L1.W[0, 0] = 10000000")),
                         ("one unit more", bigger),
                         ("the reference", t.reference),
                         ("one unit more, budget spent", bigger)]:
    score, failed = host.aim.evaluate(candidate)
    result = f"fails {', '.join(failed)}" if failed else f"score {score}"
    print(f"{label}: {result}, calls {host.calls}")
