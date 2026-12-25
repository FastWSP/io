from fastwsp.ground.scan import Names

table = Names([b"he", b"she", b"his", b"hers"], 100)
assert (len(table), table.nodes()) == (4, 10)
assert table.number(b"hers") == 1
assert table.name(3) == b"she"
assert table.longest_prefix(b"hers and his") == 1
