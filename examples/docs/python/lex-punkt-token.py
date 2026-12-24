from fastwsp.ground.lex import PunktContextFold, Splitter

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
text = "We wrote to Acme Inc. about the bill. The reply came from Acme Inc. The bill was paid."
fold = PunktContextFold(splitter, ["inc"])
fold.add(text)
marks = fold.result().marks(text)
tags = [m.tag for m in marks]
# "the" is written lower-case in the text and never upper-case inside a sentence, so "The"
# after "Inc." is evidence of a new sentence; "about" after it is evidence of none.
assert tags == ["A", "S", "AS", "S"]
assert marks[2].reason == "orthographic"
assert marks[2].first == "A"
# A sentence ends just past each mark that says so.
ends = [m.end for m in marks if m.ends_sentence]
assert text[: ends[0]] == "We wrote to Acme Inc. about the bill."
