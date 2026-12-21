from fastwsp.ground.net import forward
from fastwsp.make.build import xor
from fastwsp.make.grow import add_silent_input

more = add_silent_input(xor())
assert more.widths == [3, 2, 1]
# Whatever the new input holds, the outputs are xor's.
for z in [-4, 0, 9]:
    assert forward(more, [1, 0, z]) == [1]
