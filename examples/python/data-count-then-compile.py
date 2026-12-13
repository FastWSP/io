from fastwsp.ground.net import decide
from fastwsp.make.data import ObservedFold, from_points

classes, domain = ["no", "yes"], [[0, 1, 2, 3]]
points = [([0], 0), ([0], 1), ([0], 0), ([1], 1), ([1], 1), ([3], 0)]

# teaching by counting: the points pass through, and only their counts stay
fold = ObservedFold(domain, classes)
fold.add_all(points[:4], "aim")
for x, y in points[4:]:
    fold.add(x, y, "select")
# then compiling: the majority lookup of the counts, as a network, whenever it is read
lookup = fold.result()
conflicts = ", ".join(" ".join(map(str, x)) for x in lookup.conflicts)
print(f"{fold.seen} points counted, ceiling {lookup.ceiling}, seen in two classes:", conflicts)
answers = [f"{v} {classes[decide(lookup.reference, [v])]}" for v in range(4)]
print("the majority lookup:", ", ".join(answers))
listed = from_points(domain, classes, points).table.reference
same = "yes" if lookup.reference == listed else "no"
print("the network from_points compiles from the list:", same)

# counted in two places, merged, written and read back: the same counts as one fold
here, there = ObservedFold(domain, classes), ObservedFold(domain, classes)
here.add_all(points[:4], "aim")
there.add_all(points[4:], "select")
here.merge(there)
back = "yes" if ObservedFold.read(here.bytes()).bytes() == fold.bytes() else "no"
print(f"merged, {len(here.bytes())} bytes, read back as one fold: {back}")

try:
    fold.add([2], 0, "report")
except Exception as e:
    print("a point of the report part:", type(e).__name__, e)
