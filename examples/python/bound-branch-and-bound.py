from fastwsp.make.data import from_rule
from fastwsp.know.bound import complete, query, verify


def show(x):
    return "[" + ", ".join(map(str, x)) + "]"


t = from_rule("D5")
cube = [(0, 7)] * 3
refuel = ([0, 1, 0], 0)
cert = complete(t.reference, cube, refuel)
print("max refuel:", cert["bound"], "at", show(cert["x"]))
print(f"tree: {cert['leaves']} leaves, {cert['branches']} branches, {cert['fixed']} fixed")
print("verify:", len(verify(t.reference, cube, refuel, cert)), "reasons")
reasons = verify(t.reference, cube, refuel, dict(cert, bound=9))
print("forged bound 9:", len(reasons), "reasons, the first:", reasons[0])
for c in (9, 10):
    answer, value = query(t.reference, cube, refuel, c)
    print(f"refuel <= {c}: {answer}", value if answer == "proven" else show(value))
