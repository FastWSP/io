from fastwsp.ground.text import parse
from fastwsp.know.read import general, grade

# No compiler wrote this one: outputs relu(x0 − x1) and relu(x1 − x0).
net = parse("arch 2-2-2 relu linear\nL1.W[:, :] = [1, -1, -1, 1]\nL1.b[:] = [0, 0]\n"
            "L2.W[:, :] = [1, 0, 0, 1]\nL2.b[:] = [0, 0]")
domain = [list(range(4))] * 2
reading = general(net, domain, 4)
assert reading is not None, "a list within the cap"
assert grade(reading, net, domain) == (1, reading.size)
assert reading.decide([1, 3]) == 1
