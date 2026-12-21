from fastwsp.ground.net import forward
from fastwsp.ground.text import parse
from fastwsp.know.shrink import merge_duplicates

# The second unit is twice the first: 3 relu(x − 1) + relu(2x − 2) = 5 relu(x − 1).
net = parse("arch 1-2-1 relu linear\nL1.W[:, :] = [1, 2]\nL1.b[:] = [-1, -2]\nL2.W[:, :] = [3, 1]")
merged = merge_duplicates(net)
assert merged.widths == [1, 1, 1]
assert merged.weights() == parse("arch 1-1-1 relu linear\nL1.W[:, :] = [1]\nL1.b[:] = [-1]\n"
                                 "L2.W[:, :] = [5]").weights()
for x in [-3, 0, 1, 4]:
    assert forward(merged, [x]) == forward(net, [x])
