from fastwsp.ground.logic import clauses

text = "statement p\nreal x\nc: p implies x < 100\n"
statements, rows, definitions, found, tops = clauses(text)
assert (statements, len(rows), definitions) == (1, 1, 1)
assert found == [[-3, -1, 2], [3, 1], [3, -2]]
assert tops == [3]
