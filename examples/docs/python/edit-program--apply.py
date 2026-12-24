from fastwsp.ground import edit, text

net = text.parse("arch 1-1 linear\nL1.W[0, 0] = 2")
doubled = edit.apply(net, "L1.W[:, :] *= 2\nL1.b[0] = 1/2")
assert text.render(doubled) == "arch 1-1 linear\nL1.W[:, :] = [4]\nL1.b[:] = [1/2]"
