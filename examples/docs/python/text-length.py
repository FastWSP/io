from fastwsp.ground.text import length, parse, render

net = parse("arch 2-1 linear\nL1.W[:, :] = [1/2, -3]\nL1.b[:] = [0]")
text = render(net)
assert length(net) == len(text)
