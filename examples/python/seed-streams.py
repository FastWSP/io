from fastwsp.ground.seed import Seed

seed = Seed(20261204)
for k in [0, 1, 2, 1000000]:
    print("data.split", k, seed.draw("data.split", k))
print("net.random", 0, seed.draw("net.random", 0))
