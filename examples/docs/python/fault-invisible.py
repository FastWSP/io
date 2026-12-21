from fastwsp.ground.text import parse
from fastwsp.make.fault import is_invisible, plant

net = parse("arch 2-2 linear\nL1.W[:, :] = [1, 2, 3, 4]\nL1.b[:] = [5, 6]")
# Exchanged outputs: the same numbers, in other places.
assert is_invisible(plant(net, "swapped_outputs", rows=(0, 1)), net)
# A shifted bias changes a number.
assert not is_invisible(plant(net, "output_bias", row=0), net)
