from itertools import product
from fastwsp.make.build import compile_truth_table
from fastwsp.ground.net import decide
from fastwsp.ground.text import render

# a multiplexer: x0 picks x1 (when 0) or x2 (when 1); inputs 000 to 111
table = [0, 0, 1, 1, 0, 1, 0, 1]
net = compile_truth_table(table, 0, 2)
print(render(net))
print("table:    ", *table)
print("decisions:", *[decide(net, list(x)) for x in product([0, 1], repeat=3)])
