from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.ground.text import render
from fastwsp.measure.oracle import Budget, Batch
from fastwsp.measure.ledger import Session, replay


def show(d):
    if d is None:
        return "every byte reproduced"
    return "no end" if d[0] == "end" else f"record {d[0]}, field {d[1]}"


t = from_rule("D5")
reference, hot = render(t.reference), render(plant(t.reference, "hot_unit", unit=3))
session = Session("D5", 20261204, Budget(2), batch=Batch(8))
print("reference:", session.evaluate(reference)[0])
print("hot unit:", session.evaluate(hot)[0])
print("report:", session.report(reference))
records = session.finish().records
print(len(records), "records, replayed:", show(replay(records)))
print("the end cut off:", show(replay(records[:-1])))
records[2] = records[2].replace(b"out.score 3\n1/2\n", b"out.score 3\n3/4\n")
print("a score changed:", show(replay(records)))
