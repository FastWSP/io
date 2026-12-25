from fractions import Fraction

from fastwsp.ground.fact import findings_bytes

said = (0, 1, "name", 2, False, 3, 1)
denied = (0, 1, "name", 2, True, 2, Fraction(3, 4))
found = findings_bytes([("denied", said, denied)])
assert len(found) == 16 + 184
assert found.startswith(b"findings 1     \n")
assert findings_bytes([]) == b"findings 0     \n"
