from fastwsp.ground.net import decide
from fastwsp.search.repair import winnow

# The target x0 ∨ x2 over every point of {0, 1}³.
points = []
for k in range(8):
    x = [k >> 2 & 1, k >> 1 & 1, k & 1]
    y = int(k >> 2 & 1 == 1 or k & 1 == 1)
    points.append((x, y))
learned = winnow(points, 2, 2, "eliminate", 10)
assert learned.converged
# Theorem 7's bound, αk(log_α θ + 1) + n/θ = 2·2·2 + 3/2.
assert len(learned.mistakes) <= 9
for x, y in points:
    assert decide(learned.network, x) == y
