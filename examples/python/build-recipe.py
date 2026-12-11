from fastwsp.make.build import Recipe, realize
from fastwsp.ground.net import forward
from fastwsp.ground.text import length, render

xnor = Recipe("then(xor(), neg())")
net = realize(xnor)
print(xnor, "is", xnor.length, "characters")
print(render(net))
print("on 00 01 10 11:", *[forward(net, [a, b])[0] for a, b in [(0, 0), (0, 1), (1, 0), (1, 1)]])

big = Recipe("parity(8)")
print(big, "is", big.length, "characters; its network's text is", length(realize(big)))
