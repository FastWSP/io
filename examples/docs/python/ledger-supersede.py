from fastwsp.measure.ledger import Ruling, in_force

# ZERO, 64 zeros, is what a first ruling replaces;
# the bindings give no ZERO, so it is written out here.
ZERO = "0" * 64
first = Ruling("rate", ZERO, "1/4")
nxt = Ruling("rate", first.id, "1/5")
s = in_force([nxt, first], "rate")
assert s.standing == "chain"
assert s.in_force == nxt.id
assert Ruling.read(nxt.bytes()) == nxt
