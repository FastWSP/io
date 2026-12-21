from fastwsp.ground.edit import apply, Edit
from fastwsp.ground.net import forward
from fastwsp.ground.text import parse

# The XOR network without its biases computes a + b on bits: the edit sets them.
net = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL2.W[:, :] = [1, -2]")
edit = Edit("L1.b[:] = [0, -1]")
assert len(edit) == 1  # one statement
xor = apply(net, edit)
assert forward(xor, [1, 1]) == [0]
