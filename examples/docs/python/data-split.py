from fastwsp.make.data import from_rule, split

d7 = from_rule("D7")
parts = split(d7, 1, 5)
assert parts.split
assert len(parts.aim) + len(parts.select) + len(parts.report) == len(d7.points)
# Too few points to split into parts of at least 30 each: every role sees the whole table.
assert not split(d7, 1, 30).split
