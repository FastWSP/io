from fastwsp.ground.token import NameRules, name, name_words

rules = NameRules.read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a")
assert (rules.separators(), rules.cuts, rules.cut(1)) == (["_", "-", "."], 4, "U|Ul")
for written in ["fooBar", "FooBar", "foo_bar", "FOO__BAR", "foo-bar", "foo.bar"]:
    assert name_words(written, name(rules, written)) == ["foo", "bar"]
assert NameRules.read(rules.text()) == rules
