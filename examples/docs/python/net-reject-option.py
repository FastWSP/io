from fastwsp.ground.net import decide_or_abstain
from fastwsp.ground.text import parse

# Two outputs, x and −x.
net = parse("arch 1-2 linear\nL1.W[:, :] = [1, -1]\nL1.b[:] = [0, 0]")
assert decide_or_abstain(net, [3], 1) == 0
# A lead of 6 is not more than a margin of 10, and a tie always abstains.
assert decide_or_abstain(net, [3], 10) is None
assert decide_or_abstain(net, [0], 1) is None
