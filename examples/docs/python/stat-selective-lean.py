from fastwsp.measure.stat import Reply, selective_lean

replies = [
    Reply("answer", 1),
    Reply("ask", 1, tie=False),
    Reply("ask", None, tie=False),
    Reply("nothing"),
]
s = selective_lean(replies, [1, 1, 0, 0])
assert (s.right, s.wrong, s.asked, s.nothing) == (1, 0, 2, 1)
# Of the asks, one leaned, and to the right class.
assert (s.asked_with_lean, s.asked_without_lean, s.asked_lean_right) == (1, 1, 1)
