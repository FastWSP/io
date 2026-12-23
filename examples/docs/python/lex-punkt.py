from fastwsp.ground.lex import PunktFold, Splitter

splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\n"
    "list-markers\napostrophes '\njoiners . ,"
)
fold = PunktFold(splitter)
for _ in range(4):
    fold.add("We met Dr. Lee and Dr. Kay at noon. The talk ran late, the room was full.")
types = fold.result()
# `dr` always takes a full stop and is short: an abbreviation. `noon` and `full` take one
# too, but they are long, so their scores stay under 3/10.
assert types.abbreviations() == ["dr"]
noon = next(t for t in types.types if t.word == "noon")
assert noon.verdict == "ordinary"
# The learnt list goes into the splitter, and "Dr." no longer ends a sentence.
learnt = splitter.with_abbreviations(types.abbreviations())
assert len(learnt.split("Dr. Lee came. It rained.").sentences()) == 2
assert len(splitter.split("Dr. Lee came. It rained.").sentences()) == 3
