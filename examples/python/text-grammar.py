from fastwsp.ground.text import parse, render

net = parse("""arch 2-1 linear
L1.W[:, :] = [1/2, -3]
L1.b[:] = [0.25]""")
print(render(net))
print(render(net, layout="sparse"))

try:
    parse("arch 2-1 linear\nL1.W[:, :] = [1, 2, 3]\nL1.b[:] = [0]")
except Exception as e:
    print(type(e).__name__, e)
