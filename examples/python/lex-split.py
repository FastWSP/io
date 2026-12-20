from fastwsp.ground.lex import Pieces, Splitter

# fastwsp holds no language: the rules come in as a value, read whole and named by the digest of its bytes
splitter = Splitter.read(open("examples/data/lex-splitter.txt", encoding="utf-8").read())
print(f"the splitter: {len(splitter.bytes())} bytes, digest {splitter.digest()[:16]}...")

text = ('Dr. Land met Prof. Doig at the LSE. "Branch and bound?" she asked. They wrote it in 1960.\n\n'
        "The method:\n1. bound each branch;\n2. drop the ones that cannot win.")
pieces = splitter.split(text)
for i, paragraph in enumerate(pieces.paragraphs()):
    for sentence in paragraph:
        print(f"  paragraph {i}: {sentence}")
# a list item is a sentence of its own, and its marker never ends one; an abbreviation never does either
print("words:", " | ".join(splitter.words("The rules don't hold a language: they cut words, that's all.")))
print("the pieces read back from their text:", "the same" if Pieces.read(pieces.text()) == pieces else "different")
