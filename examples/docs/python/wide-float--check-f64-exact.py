from fastwsp.ground.wide import WideRational, check_f64_exact

tenth = WideRational.parse("1/10", 64)
# The exact value of 0.1, the float just above a tenth.
above = WideRational.parse("3602879701896397/36028797018963968", 64)
assert check_f64_exact(tenth, above, "ceiling", "refuse")
assert not check_f64_exact(tenth, above, "floor", "refuse")
# A tenth is no float's value.
assert not check_f64_exact(tenth, tenth, "ceiling", "refuse")
