from fastwsp.ground.wide import WideRational, check_enclosure

third = WideRational.parse("1/3", 64)
assert check_enclosure(third, 0.3333333333333333, 0.33333333333333337, "refuse")
assert not check_enclosure(third, 0.3333333333333333, 0.3333333333333333, "refuse")
assert not check_enclosure(third, 0.3333333333333333, 0.33333333333333337, "largest")
