from fastwsp import Refused
from fastwsp.ground.graph import Components, ComponentsFold, Rows, components, components_check


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def said(value):
    return str(value).lower()


# a hamlet after a night of snow: eight places, and each path cleared is reported by the
# place it starts from, with the hours of shovelling it took, which the parts never read
places = ["mill", "chapel", "forge", "inn", "school", "bakery", "dairy", "well"]
at = {name: i for i, name in enumerate(places)}
cleared = [
    ("forge", "mill", 3), ("chapel", "inn", 2), ("school", "forge", 1), ("well", "inn", 4),
    ("dairy", "bakery", 2), ("mill", "school", 5), ("bakery", "dairy", 1),
]
rows = Rows(len(places), [(at[u], at[v], hours) for u, v, hours in cleared])

# each place with the least place of its part, the place its parent path leads to, and its
# depth: the path of parents is a tree, rooted at the part's least place
parts = components(rows)
labels, parents, depths = parts.labels(), parts.parents(), parts.depths()
print(f"{parts.count()} parts among {parts.nodes()} places:")
for v, name in enumerate(places):
    root = parents[v] == v
    how = "its root" if root else f"by {places[parents[v]]}, depth {depths[v]}"
    print(f"  {name}: the part of {places[labels[v]]}, {how}")


# two wardens hear the reports, the morning's and the afternoon's, each knowing only their
# own: a push says whether the path joined two parts, and one between places already
# joined is not kept
def fold(reports):
    f = ComponentsFold(len(places))
    return f, [f"{u}-{v} {said(f.push(at[u], at[v]))}" for u, v, _ in reports]


morning, early = fold(cleared[:4])
afternoon, late = fold(cleared[4:])
print(f"the morning: {', '.join(early)}")
print(f"the afternoon: {', '.join(late)}")
# merged in either order, the parts of the whole day: the same labels, though each fold
# keeps the witness of the order it heard the paths in, and the check passes it
both, other = ComponentsFold(len(places)), ComponentsFold(len(places))
both.merge(morning)
both.merge(afternoon)
other.merge(afternoon)
other.merge(morning)
day, day2 = both.finish(), other.finish()
same = day.labels() == parts.labels() and day2.labels() == parts.labels()
held = refusal(lambda: components_check(rows, day))
n = both.count()
print(f"merged, {n} parts; either order the day's labels: {said(same)}, checked: {held}")

# the bytes: a line filled to a multiple of 8, then the labels, parents and depths as u32
data = parts.bytes()
head = data[:24].decode().rstrip()
print(f'{len(data)} bytes, "{head}", digest {parts.digest()[:16]}')


# the check reads the rows and the three lists and nothing else; any true witness passes,
# so school hung under forge, at depth 2, passes as well as under mill
def forged(label, parent, depth):
    lists = [list(labels), list(parents), list(depths)]
    for one, change in zip(lists, [label, parent, depth]):
        for name, value in change:
            one[at[name]] = value
    return Components.from_parts(*lists)


by_forge = forged([], [("school", at["forge"])], [("school", 2)])
as_is = refusal(lambda: components_check(rows, parts))
another = refusal(lambda: components_check(rows, by_forge))
print(f"checked: {as_is}; school by forge: {another}")
# the dairy's part named by the dairy, and the well hung under the chapel with no path
named = [("bakery", at["dairy"]), ("dairy", at["dairy"])]
by_dairy = forged(named, named, [("bakery", 1), ("dairy", 0)])
no_path = forged([], [("well", at["chapel"])], [("well", 1)])
print(f"named by the dairy: {refusal(lambda: components_check(rows, by_dairy))}")
print(f"the well by the chapel: {refusal(lambda: components_check(rows, no_path))}")
# a ninth place, past the eight, refused, and the fold as it was
before = morning.count()
ninth = refusal(lambda: morning.push(at["mill"], len(places)))
print(f"a path to a ninth place: {ninth}")
after = morning.count()
print(f"  the morning still {after} parts, as before: {said(after == before)}")
