from fastwsp.ground.scan import hits_bytes

data = hits_bytes([(1, 4, 3)])
assert len(data) == 8 + 24
assert data.startswith(b"hits 1 \n")
assert data[8:16] == (1).to_bytes(8, "little")
