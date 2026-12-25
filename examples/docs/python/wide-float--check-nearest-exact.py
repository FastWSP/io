from fastwsp.ground.wide import WideRational, check_nearest_exact

one, third, half = (WideRational.parse(text, 64) for text in ("1", "1/3", "1/2"))
assert check_nearest_exact(one, one)
# 1/3 is no float's value; and the nearest to a half is not 1.
assert not check_nearest_exact(third, third)
assert not check_nearest_exact(half, one)
