from fastwsp.ground.net import decide
from fastwsp.law.table import AgreementFold
from fastwsp.make.data import ObservedFold, from_rule
from fastwsp.make.fault import plant


def refused(make, *args):
    try:
        make(*args)
    except Exception as e:
        return f"{type(e).__name__} {e}"


# what a fold keeps is declared when it is made, and it counts every item it saw
d5 = from_rule("D5")
faulty = plant(d5.reference, "output_bias", row=1)
for keep in ["all", "only outcome wrong", "only class 1"]:
    fold = AgreementFold(faulty, "exact", keep)
    fold.add_all(d5.points)
    print(f"{keep}: kept {fold.kept} of {fold.seen}, decided right {fold.result()}")

# the k commonest (Misra & Gries): a count seen more than seen / (k + 1) times still holds a place
classes, domain = ["no", "yes"], [[0, 1, 2, 3]]
stream = [([0], 1) if i % 3 else ([i % 4], 0) for i in range(30)]
for keep in ["all", "commonest 2"]:
    fold = ObservedFold(domain, classes, keep)
    fold.add_all(stream, "aim")
    r = fold.result()
    answers = ", ".join(f"{v} {classes[decide(r.reference, [v])]}" for v in range(4))
    print(f"{keep}: kept {fold.kept} of {fold.seen}, ceiling {r.ceiling}, slack {r.slack};", answers)

# a fold takes only the policies that mean something for its items
print(refused(AgreementFold, faulty, "exact", "last 3"))
print(refused(ObservedFold, domain, classes, "only outcome right"))
print(refused(ObservedFold, domain, classes, "only role report"))
