from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
host = Host(t, split(t, 20261204), Budget(5))
score, _ = host.aim.evaluate(hot)
print("aim part, hot unit:", score)
print("keeps the reference over the hot unit:", "yes" if host.keeps(t.reference, hot) else "no")
print("keeps the hot unit over the reference:", "yes" if host.keeps(hot, t.reference) else "no")
print("report part, hot unit:", host.report(hot))
try:
    host.report(t.reference)
except Exception as e:
    print("report again:", type(e).__name__, e)
print("calls spent:", host.calls)
