from fastwsp.make.data import from_rule, split
from fastwsp.make.fault import plant
from fastwsp.measure.oracle import Budget, Host, Run
from fastwsp.search.arm import random_search

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
run = random_search(Host(t, split(t, 20261204), Budget(25)), hot, 2, 0)
b = run.bytes()
print("\n".join(b.decode().split("\n")[:14]))
print(f"{len(b)} bytes, sha256 {run.digest()}")
back = Run.read(b)
same = "yes" if back.bytes() == b else "no"
print(f"read back: calls {back.calls}, reported {back.reported}, the same bytes: {same}")

try:
    Run.read(b.replace(b"reported 5\n41/65", b"reported 6\n82/130"))
except Exception as e:
    print("82/130 for 41/65:", type(e).__name__, e)
other = Run.read(b.replace(b"reported 5\n41/65", b"reported 5\n41/64"))
another = "yes" if other.digest() != run.digest() else "no"
print("41/64 for 41/65 reads, as another run:", another)
