from fastwsp import Refused
from fastwsp.ground.vec import Meeting, Space, meet, verify_meeting


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# what a checker says: that it holds, or its first reason
def verdict(reasons):
    return f"fails: {reasons[0]}" if reasons else "holds"


# a meeting: disjoint, or scored with its shared slots, the least of them and the dot
def told(m):
    if m.is_disjoint:
        return "disjoint, nothing scored"
    return f"scored, {m.shared} slots shared, the first {m.first}, dot {m.dot}"


# a space declared: 1,024 slots, each word hashed to one by FNV-1a, unsigned, and every
# coordinate a count; its text is six lines, and its digest names it
space = Space(1024, "counts", "fnv1a64")
lines = space.text().rstrip().split("\n")[1:]
print(f"the space: {', '.join(lines)}")
print(f"  {len(space.bytes())} bytes, digest {space.digest()[:16]}")
# three notices of the parish magazine, each counted by the space itself
sale, hall, choir = [
    space.counts(notice.split(" "))
    for notice in [
        "the jumble sale opens at ten in the village hall",
        "bring your jumble to the hall before the sale on saturday",
        "choir practice tonight",
    ]
]
met = meet(space, sale, space, hall)
print(f"the sale and the hall: {told(met)}")
print(f"the sale and the choir: {told(meet(space, sale, space, choir))}")


# the meeting checked from the two spaces and rows alone, and one said to have a dot of
# 8 found
def check(m):
    return verdict(verify_meeting(space, sale, space, hall, m))


print(f"  the sale and the hall checked: {check(met)}")
print(f"  a dot of 8: {check(Meeting(space.digest(), 4, met.first, 8))}")
print(f"  the meeting: {len(met.bytes())} bytes, digest {met.digest()[:16]}")

# a week's change in loaves at two shops and the inn, each day a slot handed in, not
# hashed: the baker's and the shop's share two days and cancel to a scored 0, which a
# dot product alone would not tell from the inn's, which shares none
week = Space(7, "counts", "none")
baker, shop, inn = [(2, 1), (4, 1)], [(2, 1), (4, -1)], [(0, 3)]
print(f"the baker and the shop: {told(meet(week, baker, week, shop))}")
print(f"the baker and the inn: {told(meet(week, baker, week, inn))}")

# refused: a notice counted in a space of 512 slots, whose numbers would still multiply; a
# count asked of the week, which hashes nothing; and days out of order
half = Space(512, "counts", "fnv1a64")
choir512 = half.counts("choir practice tonight".split(" "))
print(f"512 slots: {refusal(lambda: meet(space, sale, half, choir512))}")
print(f"counted by the week: {refusal(lambda: week.counts(['bread']))}")
print(f"days out of order: {refusal(lambda: meet(week, [(4, 1), (2, 1)], week, shop))}")
