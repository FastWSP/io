from fastwsp.ground.net import decide_or_abstain
from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.measure.stat import selective, selective_paired

d5 = from_rule("D5")
moved = plant(d5.reference, "output_bias", row=0)
key = [y for _, y in d5.points]
answers = {}
for name, net, margin in [("the truck", d5.reference, 0), ("one bias moved", moved, 0), ("one bias moved", moved, 2)]:
    answers[name, margin] = [decide_or_abstain(net, x, margin) for x, _ in d5.points]
    s = selective(answers[name, margin], key)
    print(f"{name}, margin {margin}: right {s.right}, wrong {s.wrong}, asked {s.asked}; coverage {s.coverage}, risk {s.risk}")
wins, losses = selective_paired(answers["one bias moved", 2], answers["one bias moved", 0], key)
print(f"one bias moved, margin 2 against margin 0: {wins} won, {losses} lost")
