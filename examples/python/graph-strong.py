from fastwsp import Refused
from fastwsp.ground.graph import Rows, StrongComponents, strong_check, strong_components


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "holds"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a town centre after the new plan of one-way streets: each street runs from a place to
# another or round back to it, with the minutes it takes, which the parts never read
places = [
    "the station", "the square", "the church", "the market",
    "the park", "the harbour", "the library", "the hospital"
]
at = {name: i for i, name in enumerate(places)}
streets = [
    ("the station", "the square", 4), ("the square", "the church", 2),
    ("the church", "the market", 3), ("the market", "the square", 2),
    ("the market", "the park", 5), ("the park", "the harbour", 3),
    ("the harbour", "the park", 3), ("the church", "the library", 2),
    ("the park", "the hospital", 4), ("the hospital", "the hospital", 1)
]
rows = Rows(len(places), [(at[u], at[v], minutes) for u, v, minutes in streets])

# the places that reach each other both ways, each part numbered so that every street
# between two parts runs from a lower number to a higher
parts = strong_components(rows)
part, order = parts.part(), parts.order()
count = f"{parts.count()} parts among {parts.nodes()} places"
print(f"{count}, in an order the streets follow:")
for k in range(parts.count()):
    inside = [places[v] for v in order if part[v] == k]
    print(f"  {k}: {', '.join(inside)}")
# each place is reached from its part's least place, and reaches it, by the fewest streets
out_depth, in_depth = parts.out_depth(), parts.in_depth()
for name in ["the church", "the market"]:
    v = at[name]
    print(f"  {name}: {out_depth[v]} from the square, {in_depth[v]} back to it")
# a way round, in the part of least number that has one, from its least place
way = [places[v] for v in parts.cycle()]
print(f"a way round: {', '.join(way)}, and back")
data = parts.bytes()
print(f"  {len(data)} bytes, digest {parts.digest()[:16]}")

# the checker reads the streets and the parts and nothing else
print(f"  the parts checked: {refusal(lambda: strong_check(rows, parts))}")
# the library's part and the harbour's swapped: no street joins them, so both orders hold
lists = [parts.out_parent(), out_depth, parts.in_parent(), in_depth, parts.cycle()]
swap = [3 if k == 2 else 2 if k == 3 else k for k in part]
other = StrongComponents.from_parts(swap, *lists)
print(f"  the harbour before the library: {refusal(lambda: strong_check(rows, other))}")
# the station's part and the square's swapped: the street between them runs backwards
back = [1 if k == 0 else 0 if k == 1 else k for k in part]
wrong = StrongComponents.from_parts(back, *lists)
print(f"  the square before the station: {refusal(lambda: strong_check(rows, wrong))}")

# refused: lists of unequal lengths, and a part numbered past the places
short = lambda: StrongComponents.from_parts(part[1:], *lists)
print(f"a place left out: {refusal(short)}")
past = [8 if v == 0 else k for v, k in enumerate(part)]
print(f"a part numbered 8: {refusal(lambda: StrongComponents.from_parts(past, *lists))}")
