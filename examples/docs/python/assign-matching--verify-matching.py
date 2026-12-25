from fastwsp.ground.assign import Matching, matching, verify_matching

pairs = [(0, 0), (1, 0)]
assert verify_matching(2, 1, pairs, matching(2, 1, pairs)) == []
two = Matching(2, 1, [(0, 0), (1, 0)], [], [0])
assert len(verify_matching(2, 1, pairs, two)) > 0
