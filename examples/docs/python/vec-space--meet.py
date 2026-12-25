from fastwsp.ground.vec import Space, meet, verify_meeting

s = Space(1024, "counts", "fnv1a64")
a = s.counts(["to", "be", "or", "not", "to", "be"])
b = s.counts(["to", "be"])
m = meet(s, a, s, b)
assert (m.shared, m.first, m.dot) == (2, 164, 5)
assert verify_meeting(s, a, s, b, m) == []
