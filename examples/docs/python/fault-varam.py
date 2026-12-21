from fastwsp import Refused
from fastwsp.ground.net import forward
from fastwsp.ground.text import parse
from fastwsp.make.fault import plant

net = parse("arch 2-2 linear\nL1.W[:, :] = [1, 0, 0, 1]\nL1.b[:] = [0, 0]")
swapped = plant(net, "swapped_outputs", rows=(0, 1))
assert forward(swapped, [3, 5]) == [5, 3]
# A unit the network does not have is refused.
try:
    plant(net, "hot_unit", unit=9)
    raise AssertionError("unit 9 was planted")
except Refused:
    pass
