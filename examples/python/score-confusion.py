from fastwsp import Refused
from fastwsp.measure.score import Confusion, check_confusion, confusion


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a share is an exact fraction, or none where its denominator is 0, never 0
def share(x):
    return "none" if x is None else str(x)


def said(value):
    return str(value).lower()


# a sorter at a recycling yard, checked against a person sorting the same items by hand:
# the classes are numbers from 0, and the names are the caller's
names = ["paper", "glass", "tin", "foil", "card"]
at = {name: i for i, name in enumerate(names)}


def labels(words):
    return [at[w] for w in words.split(" ")]


# the morning's items and the afternoon's, each list in the order the items came
truth = labels("paper paper glass tin foil paper glass tin tin foil paper glass")
given = labels("paper glass glass tin paper paper glass tin paper tin paper glass")
morning, afternoon = Confusion(len(names)), confusion(truth[6:], given[6:], len(names))
morning.add_all(truth[:6], given[:6])
# a table of a stream cut anywhere is the merge of the tables of its parts
day = confusion(truth, given, len(names))
morning.merge(afternoon)
print(f"the morning merged with the afternoon is the day: {said(morning == day)}")
# a row for each true class, a column for each class given: what agrees is the diagonal
print("true class, by the class given:")
print(" " * 9 + "".join(f"{name:>8}" for name in names))
for t, name in enumerate(names):
    print(f"  {name:<7}" + "".join(f"{day.count(t, g):>8}" for g in range(len(names))))
# the share that agrees: with one class an item, it is precision, recall and F1 pooled
print(f"{day.items} items, {day.agreed} agreed: pooled {share(day.pooled)}")

# each class by its counts: precision is the share of the items given it that truly are
# it, recall the share of the items truly it that were given it, and F1 the items given it
# rightly over the mean of the two counts; a share is none where it has nothing to count
for c, name in enumerate(names):
    k = day.class_(c)
    precision, recall, f1 = share(k.precision), share(k.recall), share(k.f1)
    print(f"  {name}: precision {precision}, recall {recall}, F1 {f1}")
# a mean over the classes, both ways: over those where the share is defined, and over
# all of them, a share that is none counted as 0
for label, mean in [("precision", day.mean_precision()), ("F1", day.mean_f1())]:
    ways = f"over those {share(mean.over_defined)}, over all {share(mean.over_all)}"
    print(f"mean {label}, defined for {mean.defined} of {mean.classes}: {ways}")

# the table has one form in bytes, ledger fields with a cell for each count above 0
data = day.bytes()
back = said(Confusion.read(data) == day)
print(f"{len(data)} bytes, digest {day.digest()[:16]}, read back the same: {back}")
# the checker takes each item out of a copy of the claimed cells and builds no table
checked = said(check_confusion(truth, given, day))
swapped = said(check_confusion(given, truth, day))
print(f"checked: {checked}; with the two lists swapped: {swapped}")
# a class is a number below the table's, and a refused call changes nothing
print(f"a sixth class: {refusal(lambda: day.add(len(names), 0))}")
print(f"  still {day.items} items")
