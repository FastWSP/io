from fastwsp import Refused
from fastwsp.ground.align import Script

assert Script("edit", [("substitute", 1)])
try:
    Script("diff", [("substitute", 1)])
    raise AssertionError("a substitution was taken under diff")
except Refused:
    pass
