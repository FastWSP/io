from fastwsp import Refused
from fastwsp.make.data import ObservedFold

# Python names a keep by its text, read where a fold takes it; Rust's Keep is a type of its own.
def keep(text):
    return ObservedFold([[0, 1]], ["no", "yes"], text).keep

assert keep("commonest 3") == "commonest 3"
assert keep("last 5") == "last 5"
assert keep("only class 1") == "only class 1"
try:
    keep("only")
    raise AssertionError("a bare only was read")
except Refused:
    pass
