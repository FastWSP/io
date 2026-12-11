from fastwsp.ground.text import parse, render
from fastwsp.law.table import same_function
from fastwsp.make.grow import add_silent_unit

net = parse("""arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]""")
wider = add_silent_unit(net, "L1", [5, -7], 3)
print(render(wider))
print("weights:", len(net.weights()), "->", len(wider.weights()))
print("same function on 0..3 x 0..3:", same_function(net, wider, [range(4), range(4)]))
