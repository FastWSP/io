from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
for budget in (Budget(2), Budget(0)):
    print(f"budget {budget.calls}:")
    host = Host(t, split(t, 20261204), budget)
    aim = host.aim
    for net in (t.reference, hot, t.reference):
        try:
            score, _ = aim.evaluate(net)
            print(f"  score {score}, calls {aim.calls}, remaining {aim.remaining}")
        except Exception as e:
            print(" ", type(e).__name__, e)
            break
