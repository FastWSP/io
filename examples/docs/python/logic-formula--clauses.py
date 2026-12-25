from fastwsp.ground.logic import clauses

text = "real x\nreal y\na: x + 1/2 y >= 1/2\nb: 4 x > 2 - 2 y\n"
_, rows, definitions, _, tops = clauses(text)
# Both claims ask about the one row 2 x + y, at 1: at least it, and above it.
assert len(rows) == 2
assert rows[0] == ([2, 1], 1, True)
assert rows[1] == ([2, 1], 1, False)
assert (tops, definitions) == ([-1, -2], 0)
