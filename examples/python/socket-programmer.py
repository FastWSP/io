from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task
from fastwsp.host.socket import Session
from fastwsp.measure.oracle import Budget

t = from_rule("D5")
parts = split(t, 20261204)
faulty = plant(t.reference, "output_bias", row=0)
task = Task.repair(t, faulty, 0, parts)

programmers = [("one programmer", "L3.b[0] = 1"), ("another", "L3.b[0] = 2")]
for name, text in programmers:
    session = Session("once", task, t, parts, Budget(0))
    print(f"shown {len(session.view)} bytes in the setting {session.setting}, {session.remaining} calls left")
    out = session.submit(text)
    recovery, edit, full = out.verdict
    print(f"{name}: {out.form} -> recovery {recovery}, full {full}, calls {out.calls}, view {out.view[:12]}")
