from fastwsp.ground.wide import Root, WideInteger, check_root

n = WideInteger(123_456_789, 64)
claimed = Root(WideInteger(11_111, 64), WideInteger(2_468, 64))
# == on two roots is identity here: their roots and remainders are compared.
made = n.sqrt_rem()
assert (made.root, made.remainder) == (claimed.root, claimed.remainder)
assert check_root(n, claimed)
