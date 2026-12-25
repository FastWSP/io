from fastwsp.ground.scan import Matcher, Names, verify

names = Names([b"he", b"she", b"his", b"hers"], 100)
hits = Matcher(names, b"").find(b"ushers", 10)
assert verify(names, b"", b"ushers", hits) == []
assert verify(names, b"", b"ushers", hits[1:])
assert verify(names, b"", b"ushers", [(0, 2, 0)])
