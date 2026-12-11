from fastwsp.make.build import soft_step
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

net = soft_step(2, 4)
print(render(net))
for x in [1, 2, 3]:
    print(f"x = {x}: {forward(net, [x], mode='float')[0]:.6f}")
print(f"miss at 3: {1 - forward(net, [3], mode='float')[0]:.6f}")

try:
    forward(net, [3])
except Exception as e:
    print(type(e).__name__, e)
