from fastwsp.ground.vec import Meeting, Space, meet, verify_meeting

s = Space(1024, "counts", "fnv1a64")
a, b = [(3, 1), (5, 1)], [(3, 1), (5, -1)]
assert verify_meeting(s, a, s, b, meet(s, a, s, b)) == []
disjoint = Meeting(s.digest(), 0, None, None)
assert len(verify_meeting(s, a, s, b, disjoint)) > 0
