from fastwsp.ground.fact import findings_digest

a = (0, 1, "name", 2, False, 2, 1)
b = (0, 1, "name", 2, False, 3, 1)
one, other = ("agrees", a, b), ("agrees", b, a)
assert len(findings_digest([one])) == 64
assert findings_digest([one]) != findings_digest([other])
