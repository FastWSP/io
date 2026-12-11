from fastwsp.ground.edit import apply, project_out
from fastwsp.ground.text import parse, render

net = parse("arch 2-3 linear\nL1.W[:, :] = [3, 1, 0, 1, 0, 1]")
edit = project_out(net, "L1", [1, 2, 2], [0])
print(edit)
print(render(apply(net, edit)))
