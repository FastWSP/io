from fastwsp.ground.net import decide
from fastwsp.ground.text import parse, render
from fastwsp.search.repair import averaged_perceptron, perceptron

vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"]
sport = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1]]
food = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]]
counts = lambda d: [d.count(t) for t in range(len(vocabulary))]
points = [(counts(d), 0) for d in sport] + [(counts(d), 1) for d in food]
name = ["sport", "food"]

# Collins (2002): one row and one bias a class;
# a mistake adds the point to its class's row and takes it from the chosen
zeros = parse("arch 6-2 linear")
run = perceptron(zeros, points, 10)
for p, i, chosen in run.mistakes:
    print(f"pass {p}: point {i} ({name[points[i][1]]}) was taken for {name[chosen]}")
converged = "yes" if run.converged else "no"
print(f"converged: {converged}, after {run.passes} passes; "
      f"{len(run.edit)} weights changed from zeros")
print(render(run.network))

# the averaged perceptron: each weight the exact mean of its values
# after every point of every pass
avg = averaged_perceptron(zeros, points, 10)
print(render(avg.network))
fresh = counts([1, 4, 5])  # match, oven, sugar
a, b = decide(run.network, fresh), decide(avg.network, fresh)
print(f"'match oven sugar': {name[a]} and {name[b]}")
