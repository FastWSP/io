from fastwsp.ground.seed import Seed

# Python reads a stream's draws by name and index; Rust's below(10) on a stream is its own.
a = [Seed(7).draw("data.split", k) for k in range(5)]
b = [Seed(7).draw("data.split", k) for k in range(5)]
assert a == b
# Another name is another stream.
assert Seed(7).draw("data.split", 0) != Seed(7).draw("oracle.batch", 0)
