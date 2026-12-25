from fastwsp import Refused
from fastwsp.ground.align import SharedRuns, common_runs


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "holds"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# two bus routes: the stops are the tokens, each compared whole
twelve = [
    "the station", "the market", "the church", "the school",
    "the park", "the mill", "the bridge", "the inn"
]
seven = [
    "the hospital", "the market", "the church", "the school", "the library",
    "the inn", "the park", "the mill", "the bridge", "the quay"
]
# the caller states the table it allows: a cell for each pair of positions, ends included
cells = (len(twelve) + 1) * (len(seven) + 1)

# every stretch of two stops or more that both routes run, as long as it goes;
# a place on a route counts from 0, as the runs and the reasons count it
runs = common_runs(twelve, seven, 2, cells)
longest = f"the longest {runs.longest} stops"
print(f"the 12 and the 7: {runs.count} stretches together, {longest}")
for i, j, l in runs.runs:
    stops = ", ".join(twelve[i:i + l])
    print(f"  at {i} on the 12 and {j} on the 7: {stops}")
data = runs.bytes()
print(f"  {len(data)} bytes, digest {runs.digest()[:16]}")

# one stop is a stretch too: the inn, which the two routes reach at different places
ones = common_runs(twelve, seven, 1, cells)
lone = [twelve[i] for i, _, l in ones.runs if l == 1]
print(f"at one stop or more: {ones.count} stretches; alone: {', '.join(lone)}")
# each stretch of l stops holds l - 1 places where both have the same two stops in a row
print(f"places where both have the same two stops in a row: {runs.window_pairs(2)}")

# the checker reads the two routes and proves each stretch listed, and nothing more
print(f"  the stretches checked: {refusal(lambda: runs.check(twelve, seven))}")
longer = SharedRuns(2, len(twelve), len(seven), [(1, 1, 4), (4, 6, 3)])
print(f"  the first a stop longer: {refusal(lambda: longer.check(twelve, seven))}")
shorter = SharedRuns(2, len(twelve), len(seven), [(1, 1, 2), (4, 6, 3)])
print(f"  the first a stop shorter: {refusal(lambda: shorter.check(twelve, seven))}")
# a stretch left out is not seen: that none is missing rests on the walk, not the checker
fewer = SharedRuns(2, len(twelve), len(seven), [(4, 6, 3)])
print(f"  the first left out: {refusal(lambda: fewer.check(twelve, seven))}")

# refused before any work
print(f"no stop at all: {refusal(lambda: common_runs(twelve, seven, 0, cells))}")
short = lambda: common_runs(twelve, seven, 2, cells - 1)
print(f"a table one cell short: {refusal(short)}")
