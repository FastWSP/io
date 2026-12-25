from fastwsp.make.concept import Context, next_intent

c = Context(3, [[0], [0, 1], [0, 1, 2]])
first = next_intent(c, None)
assert first == (0,)  # every object has attribute 0
assert next_intent(c, first) == (0, 1)
assert next_intent(c, [0, 1, 2]) is None
