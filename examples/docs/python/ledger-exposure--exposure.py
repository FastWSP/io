from fastwsp.measure.ledger import exposure, verify_exposure

calls = [b"a", b"b", b"a", b"c"]
differ = [b"a", b"z"]
e = exposure(calls, differ)
assert (e.counts, e.exposed, e.met, e.sight) == ((2, 0), 2, 1, "exposed")
assert str(e.share) == "1/2"
assert verify_exposure(calls, differ, e) == []
