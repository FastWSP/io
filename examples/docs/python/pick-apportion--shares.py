from fastwsp.ground.pick import Shares, apportion

claims = [2, 1]
# Rounding down, the second seat is as fairly the first claim's as the second's.
s = apportion(claims, 2, "jefferson")
assert (s.method, s.seats, s.sure, s.tied, s.open) == ("jefferson", 2, (1, 0), (0, 1), 1)
assert s == Shares("jefferson", 2, [1, 0], [0, 1], 1)
assert s.only is None
assert (s.answer([0]), s.answer([1])) == ((2, 0), (1, 1))
assert s.contains([1, 1]) and not s.contains([0, 2])
assert s.text() == "pick-shares\nmethod jefferson\nseats 2\nsure 1 0\ntied 0 1\nopen 1\n"
