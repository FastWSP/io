from fastwsp import BudgetSpent, OutsideDomain
from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.host.task import Task
from fastwsp.host.socket import once
from fastwsp.measure.oracle import Host, Budget

t = from_rule("D5")
parts = split(t, 20261204)
faulty = plant(t.reference, "output_bias", row=0)
task = Task.repair(t, faulty, 0, parts)

def blind(view, oracle):
    try:
        oracle.evaluate(faulty)
    except BudgetSpent as e:
        print(f"tried the oracle: BudgetSpent, {e}")
    return "L3.b[0] = 1"

out = once(task, blind, Host(t, parts, Budget(0)))
recovery, edit, full = out.verdict
print(f"recovery {recovery}, edit {edit}, full {full}")
print(f"calls {out.calls}")
try:
    once(task, blind, Host(t, parts, Budget(5)))
except OutsideDomain as e:
    print(f"OutsideDomain: {e}")
