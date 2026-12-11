from fastwsp.make.build import priority, priority_layer
from fastwsp.ground.net import forward
from fastwsp.ground.text import render

print("priority(3)", priority(3))
layer = priority_layer(3)
print(render(layer))
for z in [(0, 1, 1), (1, 1, 1), (0, 0, 1), (0, 0, 0)]:
    print(*z, "->", *forward(layer, list(z)))

try:
    priority(128)
except Exception as e:
    print(type(e).__name__, e)
