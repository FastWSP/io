from fastwsp.ground.net import decide
from fastwsp.ground.text import parse, render
from fastwsp.search.repair import averaged_perceptron, perceptron

vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"]
sport = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1]]
food = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]]
counts = lambda d: [d.count(t) for t in range(len(vocabulary))]
points = [(counts(d), 0) for d in sport] + [(counts(d), 1) for d in food]

# Collins (2002): one row and one bias a class; a mistake adds the point to its class's row and takes it from the chosen
zeros = parse("arch 6-2 linear")
run = perceptron(zeros, points, 10)
for p, i, chosen in run.mistakes:
    print(f"pass {p}: point {i} ({['sport', 'food'][points[i][1]]}) was taken for {['sport', 'food'][chosen]}")
print(f"converged: {'yes' if run.converged else 'no'}, after {run.passes} passes; {len(run.edit)} weights changed from zeros")
print(render(run.network))

# the averaged perceptron: each weight the exact mean of its values after every point of every pass
avg = averaged_perceptron(zeros, points, 10)
print(render(avg.network))
new = counts([1, 4, 5])  # match, oven, sugar
print("'match oven sugar':", ["sport", "food"][decide(run.network, new)], "and", ["sport", "food"][decide(avg.network, new)])
