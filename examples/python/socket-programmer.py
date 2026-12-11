from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task
from fastwsp.host.socket import once
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
parts = split(t, 20261204)
faulty = plant(t.reference, "output_bias", row=0)
task = Task.repair(t, faulty, 0, parts)

class Fixed:
    def __init__(self, edit):
        self.edit = edit

    def __call__(self, view, oracle):
        print(f"shown {len(view)} bytes, {oracle.remaining} calls left")
        return self.edit

programmers = [("an object", Fixed("L3.b[0] = 1")), ("a closure", lambda view, oracle: "L3.b[0] = 2")]
for name, programmer in programmers:
    out = once(task, programmer, Host(t, parts, Budget(0)))
    recovery, edit, full = out.verdict
    print(f"{name}: {out.form} -> recovery {recovery}, full {full}, calls {out.calls}, view {out.view[:12]}")
