from fastwsp.ground.net import Network
from fastwsp.law.count import signature
from fastwsp.make.data import from_rule

written = from_rule("D5").reference
drawn = Network.random(written.widths, 20261204)
for name, net in [("written", written), ("random", drawn)]:
    zeros, distinct = signature(net)
    print(name, "zeros", zeros, "distinct", distinct)
