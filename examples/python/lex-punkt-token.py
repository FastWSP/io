from fastwsp.ground.lex import PunktContextFold, Splitter, punkt_marks, punkt_types

# fastwsp holds no language, and these rules list no abbreviation: the text's own counts
# have to find them
splitter = Splitter.read(
    "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n"
    "abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,")
text = ("The boat left at 6 a.m. with Capt. J. Reed at the helm. By 9 a.m. the swell "
        "stood at two metres. Dr. Hale read the glass at noon. It fell a point an "
        "hour. At 2 p.m. Dr. Hale asked Capt. J. Reed to turn for home. The boat was "
        "back by 5 p.m. The wind fell at dusk. Dr. Hale wrote it all down at 7 p.m. "
        "that night.")
# every full stop that ends a token gets a mark: the type stage's tag first, then what the
# token after it makes of it
marks = punkt_marks(splitter, text)


def tagged(tag):
    return sum(1 for m in marks if m.tag == tag)


def before(m):
    return text[:m.end].split(" ")[-1]


def after(m):
    return text[m.end:].strip().split(" ")[0]


def shown(m):
    return f"{before(m)} before {after(m)}: {m.first}, then {m.tag} ({m.reason})"


ended = sum(1 for m in marks if m.ends_sentence)
print(f"{len(marks)} full stops: {tagged('A')} tagged A, {tagged('S')} S, "
      f"{tagged('AS')} AS; a sentence ends at {ended} of them")
# p.m. is an abbreviation, and The after it is a word the text writes lower-case too, and
# never upper-case inside a sentence: a sentence ends there as well
for m in marks:
    if m.reason != "type":
        print(f"  {shown(m)}")
types = punkt_types(splitter, text)
learnt = splitter.with_abbreviations(types.abbreviations())
print(f"sentences: {len(splitter.split(text).sentences())} by the rules alone, "
      f"{len(learnt.split(text).sentences())} with the list the type stage learnt "
      f"({', '.join(types.abbreviations())}), {ended} by the marks")

# Capt. stands twice, too seldom for the type stage to learn it, so the learnt list and
# the marks both end a sentence after it. The fold takes any list: the one learnt, and
# with it a type the caller knows
abbreviations = [*types.abbreviations(), "capt"]
fold = PunktContextFold(splitter, abbreviations)
fold.add(text)
context = fold.result()
ends = [before(m) for m in context.marks(text) if m.ends_sentence]
print(f"with capt handed in: {len(ends)} sentences, ending {' '.join(ends)}")


# the four facts the orthographic heuristic reads of a type
def yes(fact):
    return "yes" if fact else "no"


for word in ("the", "reed"):
    upper, lower, upper_inside, lower_after_end = context.written(word)
    print(f"  {word}: written upper-case {yes(upper)}, lower-case {yes(lower)}, "
          f"upper-case inside a sentence {yes(upper_inside)}, "
          f"lower-case after a sure end {yes(lower_after_end)}")
# a single letter or a number and the type after it, tied by Dunning's ratio where it
# reaches the paper's 7.88
print(f"thresholds {' and '.join(str(t) for t in context.thresholds)}: "
      f"{len(context.collocations)} collocations, "
      f"{len(context.starters)} frequent sentence starters, "
      f"{context.undecided} ties left undecided")
for first, second, found in context.collocations:
    k1, n1, k2, n2 = found.counts
    print(f"  {first} {second}: {k1} of {n1} against {k2} of {n2}, "
          f"ratio about {found.ratio.lo:.2f}")

# with the first threshold at 20 no pair is a collocation, and J. still ends nothing: Reed
# is upper-case and never written lower-case, a name
strict = PunktContextFold(splitter, abbreviations, collocation=20, starter=30)
strict.add(text)
held = strict.result()
j = next(m for m in held.marks(text) if before(m) == "J.")
print(f"at 20: {len(held.collocations)} collocations; {shown(j)}")
