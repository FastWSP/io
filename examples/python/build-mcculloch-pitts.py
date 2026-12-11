from fastwsp.make.build import conj, disj, neg, xor
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

print(render(xor()))
pairs = [(0, 0), (0, 1), (1, 0), (1, 1)]
for name, net in [("AND", conj(2)), ("OR", disj(2)), ("XOR", xor())]:
    print(name, "on 00 01 10 11:", *[forward(net, [a, b])[0] for a, b in pairs])
print("NOT on 0 1:", *[forward(neg(), [a])[0] for a in (0, 1)])
