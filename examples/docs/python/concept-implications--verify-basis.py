from fastwsp.make.concept import Basis, Context, concepts, implications, verify_basis

c = Context(3, [[0], [0, 1], [0, 1, 2]])
every = concepts(c, None, 2**16)
assert verify_basis(c, every, implications(c, 100)) == []
# Without its first rule the list no longer gives attribute 0 from nothing.
short = Basis(3, [([0, 2], [1])])
assert len(verify_basis(c, every, short)) > 0
