from fastwsp.ground.scan import Matcher, Names

matcher = Matcher(Names([b"he"], 100), b"")
state = matcher.start()
matcher.push(state, b"the", 10)
assert state.position() == 3
