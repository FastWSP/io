from fastwsp.ground.net import decide_or_abstain
from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.measure.stat import (
    SelectiveFold, SelectivePairedFold, selective, selective_paired
)

d5 = from_rule("D5")
moved = plant(d5.reference, "output_bias", row=0)
key = [y for _, y in d5.points]
answers = {}
cases = [
    ("the truck", d5.reference, 0),
    ("one bias moved", moved, 0),
    ("one bias moved", moved, 2),
]
for name, net, margin in cases:
    answers[name, margin] = [decide_or_abstain(net, x, margin) for x, _ in d5.points]
    s = selective(answers[name, margin], key)
    print(f"{name}, margin {margin}: right {s.right}, wrong {s.wrong}, asked {s.asked}; "
          f"coverage {s.coverage}, risk {s.risk}")
moved_2, moved_0 = answers["one bias moved", 2], answers["one bias moved", 0]
wins, losses = selective_paired(moved_2, moved_0, key)
print(f"one bias moved, margin 2 against margin 0: {wins} won, {losses} lost")

# as folds the caller holds: the items pass through one at a time,
# and only the counts stay
fold, paired = SelectiveFold(), SelectivePairedFold()
for a, b, y in zip(moved_2, moved_0, key):
    fold.add(a, y)
    paired.add(a, b, y)
s, (wins, losses) = fold.result(), paired.result()
print(f"as folds, margin 2: coverage {s.coverage}, risk {s.risk};", end=" ")
print(f"against margin 0: {wins} won, {losses} lost")
