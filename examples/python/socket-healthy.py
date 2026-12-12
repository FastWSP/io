from fastwsp.make.data import from_rule, split
from fastwsp.host.task import Task
from fastwsp.host.socket import Session
from fastwsp.measure.oracle import Budget

t = from_rule("D5")
parts = split(t, 20261204)
task = Task.healthy(t, t.reference, 0)
answers = [("leave it", None), ("nudge", "L1.b[0] += 1")]

for name, answer in answers:
    out = Session("healthy", task, t, parts, Budget(0)).submit(answer)
    unchanged, damage = out.verdict
    print(f"{name}: {out.form} -> unchanged {unchanged}, damage {damage}")
