from fastwsp.ground.wide import Division, WideInteger, check_division

n, d = WideInteger(7, 64), WideInteger(-2, 64)
claimed = Division(WideInteger(-3, 64), WideInteger(1, 64))
# == on two divisions is identity here: their quotients and remainders are compared.
made = n.div_rem(d)
assert (made.quotient, made.remainder) == (claimed.quotient, claimed.remainder)
assert check_division(n, d, claimed)
