from fastwsp import Refused
from fastwsp.ground.span import Span
from fastwsp.ground.token import NameRules, Tokens, check_name, name, name_words


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def truth(value):
    return str(value).lower()


# how a name is cut: the characters that part its words, and the rules, in rank order, of
# the classes a word begins between: l lower-case, U upper-case, a any letter, 9 a digit
rules = NameRules.read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a")
cuts = " ".join(rules.cut(k) for k in range(rules.cuts))
print(f"separators {' '.join(rules.separators())}; cuts in rank order {cuts}")

# one name written five ways, each cut and its words lower-cased: one list of words
ways = ["loadCsvFile", "LoadCSVFile", "load_csv_file", "LOAD-CSV-FILE", "load.csv.file"]
print("one name written five ways:")
for written in ways:
    print(f"  {written}: {' '.join(name_words(written, name(rules, written)))}")

# each word of a name with what began it, the start of a run or the first rule that holds;
# the name is ASCII, so its bytes and its characters count alike
header = "parseHTTP2Header"
found = name(rules, header)


def began(p):
    return "at the start" if p.label == 1 else f"by {rules.cut(p.label - 2)}"


words = [f"{header[p.start:p.end]} {began(p)}" for p in found.tokens()]
print(f"{header}: {', '.join(words)}")
# another table, without the rules for digits, cuts it otherwise
plain = NameRules.read("names\nseparators _\ncuts l|U U|Ul")
print(f"  without the digit rules: {' '.join(name_words(header, name(plain, header)))}")

# a table's text may have extra spaces and a final line feed, and is written in one form,
# so a table has one digest
loose = NameRules.read("names\nseparators   _ -  .\ncuts  l|U U|Ul a|9  9|a\n")
same = truth(loose.text() == rules.text())
digest = loose.digest()[:16]
print(f"the table written loosely: the same text {same}, digest {digest}")

# the checker reads each rule by a matcher of its own: the cut after parse moved a byte on
first = found.piece(0).end


def on(x):
    return x + 1 if x == first else x


moved = [Span(on(p.start), on(p.end), p.label) for p in found.pieces()]
forged = Tokens("byte", found.length, moved)
held = truth(check_name(rules, header, found))
print(f"checked: {held}; the first cut a byte on: {truth(check_name(rules, header, forged))}")
# the pieces of one name do not fit another
print("the pieces of parseHTTP2Header given for parseHTTP:")
print(f"  {refusal(lambda: name_words('parseHTTP', found))}")
