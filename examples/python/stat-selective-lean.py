from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.measure.stat import (
    Reply, SelectiveLeanFold, reply, selective_lean, selective_lean_paired
)

d5 = from_rule("D5")
moved = plant(d5.reference, "output_bias", row=0)
key = [y for _, y in d5.points]
replies = [reply(moved, x, 2) for x, _ in d5.points]
replies[-1] = Reply("nothing")  # an answer that never came
s = selective_lean(replies, key)
print(f"right {s.right}, wrong {s.wrong}, asked {s.asked}, nothing {s.nothing}")
print(f"asks with a lean {s.asked_with_lean}, on a tie {s.asked_on_tie}, "
      f"the lean right {s.asked_lean_right}")
print(f"the top class right {s.top_right} of {s.top_of}; "
      f"coverage {s.coverage}, risk {s.risk}")

halves = [SelectiveLeanFold(), SelectiveLeanFold()]
for i, (r, y) in enumerate(zip(replies, key)):
    halves[i % 2].add(r, y)
halves[0].merge(halves[1])
merged = halves[0].result()
same = merged.asked_lean_right == s.asked_lean_right and merged.right == s.right
print("two halves folded and merged, the same counts:", same)

at_0 = [reply(moved, x, 0) for x, _ in d5.points]
for order in ("right-asked-wrong", "right-or-not"):
    p = selective_lean_paired(replies, at_0, key, order)
    print(f"margin 2 against margin 0, {order}: {p.wins} won, {p.losses} lost of {p.items}")
