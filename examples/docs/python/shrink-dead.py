from fastwsp.ground.net import forward
from fastwsp.ground.text import parse
from fastwsp.know.shrink import drop_dead

# relu(x) + relu(−x) = |x|; on x ∈ [0, 5] the second unit is dead.
net = parse("arch 1-2-1 relu linear\nL1.W[:, :] = [1, -1]\nL2.W[:, :] = [1, 1]")
small = drop_dead(net, [(0, 5)])
assert small.widths == [1, 1, 1]
assert forward(small, [4]) == forward(net, [4])
# No claim off the box.
assert forward(small, [-2]) != forward(net, [-2])
