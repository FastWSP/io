from fastwsp.ground.lex import PunktFold, Splitter, punkt_types

# fastwsp holds no language, and these rules list no abbreviation: the text's own counts
# have to find them
splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n"
    "abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,")
text = ("The boat left at 6 a.m. with Capt. Reed at the helm. By 9 a.m. the swell "
        "stood at approx. two metres. Dr. Hale read the glass at noon. It fell a "
        "point an hour. At 2 p.m. Dr. Hale asked Capt. Reed to turn for home. The "
        "boat was back by 5 p.m. and the wind fell. Dr. Hale wrote it all down at 7 "
        "p.m. that night.")
types = punkt_types(splitter, text)
print(f"{types.tokens} tokens, {types.periods} of them ending in one full stop, "
      f"of {len(types.types)} types")
# short and always before a full stop: an abbreviation;
# long, seen seldom, or seen without one: an ordinary word
shown = ("capt", "dr", "fell", "noon", "p.m")
for t in types.types:
    if t.word in shown:
        print(f"  {t.word}: {t.with_period} with a full stop, {t.without_period} without, "
              f"score about {t.score.lo:.4f}, {t.verdict}")
# the list learnt goes into the rules, and a full stop after one of its types
# ends no sentence
learnt = splitter.with_abbreviations(types.abbreviations())
print(f"learnt: {', '.join(types.abbreviations())}; the text is "
      f"{len(splitter.split(text).sentences())} sentences before, "
      f"{len(learnt.split(text).sentences())} after")

# Kiss & Strunk (2006), rows of their Table 2 by its counts, in their sample of
# 351,529 tokens; 20,994 of them ending in a full stop fit the ratios the table prints
fold = PunktFold(splitter)
rows = [("n.h", 5, 0), ("u.s.a", 5, 0), ("alex", 8, 2), ("ore", 5, 1), ("mo", 8, 3)]
for word, k, c in rows:
    fold.add_counts(word, k, c)
fold.add_counts("x" * 40, 20994 - 31, 0)
fold.add_tokens(351529 - 20994 - 6)
for t in fold.result().types:
    if t.length < 40:
        print(f"  {t.word}: log λ about {t.log_lambda.lo:.2f}, "
              f"score in [{t.score.lo}, {t.score.hi}], {t.verdict}")
