from fastwsp.make.data import from_rule, split
from fastwsp.host.task import Task
from fastwsp.host.socket import healthy
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
parts = split(t, 20261204)
task = Task.healthy(t, t.reference, 0)
programmers = [("leave it", lambda view, oracle: None), ("nudge", lambda view, oracle: "L1.b[0] += 1")]

for name, programmer in programmers:
    out = healthy(task, programmer, Host(t, parts, Budget(0)))
    unchanged, damage = out.verdict
    print(f"{name}: {out.form} -> unchanged {unchanged}, damage {damage}")
