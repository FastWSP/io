from fastwsp.ground.net import decide
from fastwsp.ground.text import parse
from fastwsp.search.repair import perceptron

# AND of two bits, from a network of zeros: one linear layer, two classes.
start = parse("arch 2-2 linear")
points = [([0, 0], 0), ([0, 1], 0), ([1, 0], 0), ([1, 1], 1)]
learned = perceptron(start, points, 20)
assert learned.converged
for x, y in points:
    assert decide(learned.network, x) == y
assert learned.mistakes
