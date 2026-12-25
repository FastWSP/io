from fractions import Fraction

from fastwsp.measure.ledger import exposure, verify_exposure

calls = [b"a", b"b", b"a", b"c"]
differ = [b"a", b"z"]
e = exposure(calls, differ)
assert (e.counts, e.exposed, e.met) == ((2, 0), 2, 1)
assert (e.sight, e.share) == ("exposed", Fraction(1, 2))
assert verify_exposure(calls, differ, e) == []
