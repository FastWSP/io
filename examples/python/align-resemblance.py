from fastwsp import Refused
from fastwsp.ground.align import Overlap, common_runs, overlap


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "holds"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# the counts an overlap holds, written out
def counts(o):
    return f"{o.first_distinct} and {o.second_distinct}, {o.shared} in both"


# two forecasts for the same day: the words are the tokens, each compared whole
monday = "rain in the morning then sun in the afternoon and rain again at night"
tuesday = "sun in the morning then rain in the afternoon and sun again at night"
first, second = monday.split(" "), tuesday.split(" ")
# the caller states the most words it allows read: every window of three of both, once
windows = len(first) - 2 + (len(second) - 2)
cells = windows * 3

# a window is three words in a row; each forecast's different windows, and those in both
three = overlap(first, second, 3, cells)
print(f"windows of three words: {counts(three)}, {three.pairs} places alike")
in_first = f"the first in the second {three.first_contained()}"
print(f"  alike: {three.resemblance()}; {in_first}")
data = three.bytes()
print(f"  {len(data)} bytes, digest {three.digest()[:16]}")
# a window of one word: the same words, so the two forecasts are alike in full
one = overlap(first, second, 1, cells)
print(f"windows of one word: {counts(one)}, alike: {one.resemblance()}")

# a shorter forecast is held whole in the first: every window of it is one of the first's
later = "sun in the afternoon".split(" ")
part = overlap(later, first, 3, cells)
held = f"{part.first_contained()}, the first in it {part.second_contained()}"
print(f"sun in the afternoon, in the first: {held}")

# checked by a count by equality alone, with no order and no sort;
# it compares every two windows: the windows of both, squared, times the width
most = windows * windows * 3
print(f"  the counts recounted: {refusal(lambda: three.check(first, second, most))}")
forged = Overlap(3, len(first), len(second), 12, 12, 8, 8)
print(f"  one shared too many: {refusal(lambda: forged.check(first, second, most))}")
# and the places alike tied to the runs the two forecasts share, reading no word
table = (len(first) + 1) * (len(second) + 1)
runs = common_runs(first, second, 3, table)
tied = refusal(lambda: three.check_runs(runs))
print(f"  tied to the {runs.count} shared runs: {tied}")
extra = Overlap(3, len(first), len(second), 12, 12, 7, 8)
print(f"  a place too many: {refusal(lambda: extra.check_runs(runs))}")

# over no window a ratio is nothing over nothing, which is refused, never 0 or 1
wide = overlap(later, later, 5, cells)
none = refusal(lambda: wide.resemblance())
print(f"windows of five words: {counts(wide)}, alike: {none}")
print(f"a window of no word: {refusal(lambda: overlap(first, second, 0, cells))}")
