from fastwsp.law.count import compiled_size, params

# 4 rules over 2 inputs, with 3 distinct comparisons and 2 actions: widths [2, 6, 4, 2].
assert compiled_size(2, 3, 4, 2, "weighted") == params([2, 6, 4, 2])
assert compiled_size(2, 3, 4, 2, "weighted") == 56
# The layered layout adds a layer of 4 units.
assert compiled_size(2, 3, 4, 2, "layered") == params([2, 6, 4, 4, 2])
