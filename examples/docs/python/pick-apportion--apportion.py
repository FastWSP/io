from fastwsp.ground.pick import apportion, verify_shares

claims = [46000, 25100, 12210, 8350, 8340]


def seats(m):
    return apportion(claims, 21, m).only


assert seats("hamilton") == (10, 5, 2, 2, 2)
assert seats("jefferson") == (11, 6, 2, 1, 1)
assert seats("webster") == (9, 5, 3, 2, 2)
# One seat and two equal claims: both answers are fair, and neither is picked.
one = [1, 1]
s = apportion(one, 1, "webster")
assert (s.sure, s.tied, s.open) == ((0, 0), (0, 1), 1)
assert verify_shares(one, s) == []
