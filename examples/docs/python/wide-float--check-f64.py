from fastwsp.ground.wide import WideRational, check_f64

third = WideRational.parse("1/3", 64)
assert check_f64(third, 0.33333333333333337, "ceiling", "refuse")
assert not check_f64(third, 0.3333333333333333, "ceiling", "refuse")
assert check_f64(third, 0.3333333333333333, "floor", "refuse")
