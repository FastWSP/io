from fastwsp import Refused
from fastwsp.make.build import priority

# 8 = 4 + 2 + 1 + 1: each weight beats every later one and the default together.
assert priority(3) == [8, 4, 2]
assert priority(0) == []
try:
    priority(128)
    raise AssertionError("128 weights were given")
except Refused:
    pass
