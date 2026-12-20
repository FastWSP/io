from fastwsp.ground.lex import SuffixRules, TermMap

# Porter's rules of 1980, written in his own notation and read as a value; the crate runs whatever rules it is given
rules = SuffixRules.read(open("examples/data/lex-porter-1980.txt", encoding="utf-8").read())
print(f"the rules: {len(rules.bytes())} bytes, digest {rules.digest()[:16]}...")
for word in ["caresses", "ponies", "relational", "conditional", "hopping", "generalization", "agreed", "sky"]:
    print(f"  {word} -> {rules.stem(word)}, measure {rules.measure(word)}")

# any other normaliser's output comes in as a term map; what it does not hold is counted
irregular = TermMap.read("term-map\nmice\tmouse\nran\trun\n")
terms, outside = irregular.map(["mice", "ran", "fast"])
print("mice ran fast ->", " ".join(terms), f"({outside} not in the map)")
try:
    SuffixRules.read("suffix-rules\nletters a b\nstep 1a\nX -> Y\n")
except Exception as e:
    print("rules that do not read:", type(e).__name__, e)
