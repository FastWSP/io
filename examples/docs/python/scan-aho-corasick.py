from fastwsp.ground.scan import Matcher, Names

matcher = Matcher(Names([b"he", b"she", b"his", b"hers"], 100), b"")
assert matcher.find(b"ushers", 10) == [(1, 4, 3), (2, 4, 0), (2, 6, 1)]
