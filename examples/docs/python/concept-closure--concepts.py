from fastwsp.make.concept import Context, concepts

c = Context(3, [[0], [1], [2]])
every = concepts(c, None, 10)
assert every.whole
assert every.intents == ((), (2,), (1,), (0,), (0, 1, 2))
# Two, then the rest from where they stopped: the same sets.
two = concepts(c, None, 2)
rest = concepts(c, two.last, 10)
assert two.intents + rest.intents == every.intents
