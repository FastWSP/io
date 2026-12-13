from fastwsp.make.data import Observed, Split, Table, from_points, from_rule, split

d5 = from_rule("D5")
b = d5.bytes()
print("\n".join(b.decode().split("\n")[:8]))
print(f"D5: {len(b)} bytes, sha256 {d5.digest()}")
print("read back, the same bytes:", "yes" if Table.read(b).bytes() == b else "no")

s = split(d5, 20261204)
same = Split.read(s.bytes()).bytes() == s.bytes()
print(f"its split: {len(s.bytes())} bytes, read back the same:", "yes" if same else "no")

points = [([0], 0), ([0], 1), ([0], 0), ([1], 1), ([1], 1), ([3], 0)]
o = from_points([[0, 1, 2, 3]], ["no", "yes"], points)
r = Observed.read(o.bytes(features=["hour"]))
before, after = ", ".join(o.table.features), ", ".join(r.table.features)
print(f"an observed table, named on the way out: {before} -> {after}, ceiling {r.ceiling}")

try:
    Table.read(b.replace(b"answers 5\nclass", b"answers 5\nvalue"))
except Exception as e:
    print("answers value for class:", type(e).__name__, e)
