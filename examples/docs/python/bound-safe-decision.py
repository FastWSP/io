from fractions import Fraction
from fastwsp.ground.text import parse
from fastwsp.know.bound import decision_safe

# Outputs x and −x; at x = 3 the decision is 0, by a margin of 6.
net = parse("arch 1-2 linear\nL1.W[:, :] = [1, -1]\nL1.b[:] = [0, 0]")
x = [3]
# Each output moves by at most δ · (3 + 1): safe while 8δ < 6.
assert decision_safe(net, x, Fraction(1, 2))
assert not decision_safe(net, x, 1)
