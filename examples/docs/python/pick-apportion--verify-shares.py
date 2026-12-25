from fastwsp.ground.pick import Shares, apportion, verify_shares

claims = [3, 1]
s = apportion(claims, 2, "jefferson")
assert s.only == (2, 0)
assert verify_shares(claims, s) == []
# One seat each is not what rounding down gives, and the checker says so.
forged = Shares("jefferson", 2, [1, 1], [], 0)
assert verify_shares(claims, forged)
