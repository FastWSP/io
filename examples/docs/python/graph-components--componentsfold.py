from fastwsp import Refused
from fastwsp.ground.graph import ComponentsFold

left = ComponentsFold(4)
assert left.push(0, 1)  # joined two parts: kept
assert not left.push(1, 0)  # already joined: not kept
right = ComponentsFold(4)
assert right.push(3, 2)
assert right.push(2, 1)
left.merge(right)
assert (left.nodes(), left.count()) == (4, 1)
parts = left.finish()
assert parts.labels() == [0, 0, 0, 0]
assert parts.parents() == [0, 0, 1, 2]
assert parts.depths() == [0, 1, 2, 3]
try:
    left.push(0, 4)  # no node 4
    raise AssertionError("a node 4 was pushed")
except Refused:
    pass
