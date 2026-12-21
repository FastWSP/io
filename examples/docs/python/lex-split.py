from fastwsp.ground.lex import Splitter

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations dr\ninitials yes\n"
    "list-markers -\napostrophes '\njoiners . ,"
)
pieces = splitter.split("Dr. Lee came. It rained! Did it?")
assert pieces.sentences() == ["Dr. Lee came.", "It rained!", "Did it?"]
assert splitter.words("It's 2.5 m.") == ["it's", "2.5", "m"]
