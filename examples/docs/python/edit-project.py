from fastwsp.ground import edit, text

net = text.parse("arch 2-3 linear\nL1.W[:, :] = [3, 1, 0, 1, 0, 1]")
d = [1, 2, 2]
e = edit.project_out(net, "L1", d, [0])
assert str(e) == "L1.W[:, 0] = [8/3, -2/3, -2/3]"
