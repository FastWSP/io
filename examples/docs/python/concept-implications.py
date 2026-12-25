from fastwsp.make.concept import Context, implications

# A chain: every object has 0, and whoever has 2 has 1.
c = Context(3, [[0], [0, 1], [0, 1, 2]])
base = implications(c, 100)
assert base.rules == (((), (0,)), ((0, 2), (1,)))
assert base.closure([2]) == (0, 1, 2)
assert base.text() == "concept-basis\nattributes 3\npremise none\ngives 0\npremise 0 2\ngives 1\n"
