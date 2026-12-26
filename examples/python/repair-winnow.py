from fastwsp.ground.net import decide
from fastwsp.ground.text import render
from fastwsp.search.repair import winnow

# Littlestone (1988): six yes-or-no features, and a class of 1 or 0;
# the weights start at 1 and only move on a mistake
features = ["goal", "match", "team", "bread", "oven", "sugar"]
points = [
    ([0, 0, 0, 1, 1, 1], 0),
    ([1, 1, 0, 0, 0, 0], 1),
    ([1, 0, 1, 0, 0, 0], 1),
    ([0, 1, 1, 0, 0, 0], 1),
    ([0, 0, 0, 1, 1, 0], 0),
    ([0, 0, 0, 1, 0, 1], 0),
    ([1, 0, 0, 0, 0, 1], 1),
    ([0, 0, 1, 0, 1, 0], 1),
]
for variant in ["eliminate", "demote"]:
    # alpha 2: a missed 1 doubles each weight it holds;
    # a false 1 sets them to 0, or halves them; theta 2
    run = winnow(points, 2, 2, variant, 10)
    converged = "yes" if run.converged else "no"
    print(f"{variant}: {len(run.mistakes)} mistakes, "
          f"converged {converged} after {run.passes} passes")
    print(render(run.network))
    asks = [
        ("goal sugar", [1, 0, 0, 0, 0, 1]),
        ("bread oven", [0, 0, 0, 1, 1, 0]),
        ("match oven sugar", [0, 1, 0, 0, 1, 1]),
    ]
    said = [f"'{name}' is class {decide(run.network, x)}" for name, x in asks]
    print("  " + " | ".join(said))
