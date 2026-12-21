from fastwsp.ground.lex import SuffixRules

rules = SuffixRules.read(
    "suffix-rules\nletters a b c d e f g h i j k l m n o p q r s t u v w x y z\nvowels a e i o u\n"
    "semivowels y\ncvc-not w x y\nshortest 3\nstep 1a\nSSES -> SS\nIES -> I\nSS -> SS\nS ->"
)
assert rules.stem("caresses") == "caress"
assert rules.stem("ponies") == "poni"
assert rules.stem("cats") == "cat"
assert rules.measure("trouble") == 1
