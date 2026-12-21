from fastwsp.know.bound import unit_status
from fastwsp.make.build import xor

# On [0, 1]², a + b ≥ 0 always, and a + b − 1 takes both signs; the output layer is linear.
status = unit_status(xor(), [(0, 1), (0, 1)])
assert status == [["active", "unstable"], None]
