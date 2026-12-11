from fastwsp.ground.text import length, parse, render
from fastwsp.make.data import from_rule

net = parse("arch 2-1 linear\nL1.W[:, :] = [1/3, 0]")
print(render(net, layout="sparse"))
print("dense", length(net))
print("sparse", length(net, layout="sparse"))
print("dense, 4 decimals", length(net, decimals=4))

d5 = from_rule("D5").reference
print("D5 dense", length(d5), "sparse", length(d5, layout="sparse"))
