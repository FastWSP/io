from fastwsp.make.data import from_rule, Table

d7 = from_rule("D7")
data = d7.bytes()
assert data.startswith(b"record 5\ntable\n")
assert Table.read(data).digest() == d7.digest()  # read back, the same table
assert len(d7.digest()) == 64
