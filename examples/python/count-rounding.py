from fastwsp.ground.net import forward
from fastwsp.ground.text import parse, render
from fastwsp.law.count import rounding_shift

x = [1, -2, 3]
print("bound", rounding_shift(x, 3))
for w in ["1/3, 2/3, 1/7", "1/2000, -1/2000, 1/2000"]:
    unit = parse(f"arch 3-1 linear\nL1.W[:, :] = [{w}]\nL1.b[:] = [1/2000]")
    rounded = parse(render(unit, decimals=3))
    print("moved", abs(forward(rounded, x)[0] - forward(unit, x)[0]))
