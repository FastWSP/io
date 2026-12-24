from fastwsp import Refused
from fastwsp.ground.align import Script, edit_distance, edit_script, error_rate


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a line of a harbour log as it was said, and as it was taken down: the words are the tokens
said = "the tide turned at nine and the boats came in before dark".split(" ")
taken = "the tide turned at night and boats came in well before dark".split(" ")
# the caller states the table it allows: a cell for each pair of positions, ends included
cells = (len(said) + 1) * (len(taken) + 1)
least = edit_distance(said, taken, cells)
sizes = f"{len(said)} words said, {len(taken)} taken down"
print(f"{sizes}: {least} edits at the least, in a table of {cells} cells")

# a script holds steps and no word: read against the two lines, each run names its words
script = edit_script(said, taken, cells)
i = j = 0
for step, count in script.runs:
    heard = " ".join(said[i:i + count])
    noted = " ".join(taken[j:j + count])
    words = f"{heard} -> {noted}" if step == "substitute" else noted if step == "insert" else heard
    print(f"  {step} {count}: {words}")
    if step != "insert":
        i += count
    if step != "delete":
        j += count
print(
    f"kept {script.kept}, substituted {script.substituted}, deleted {script.deleted},",
    f"inserted {script.inserted}: cost {script.cost}",
)
# the word error rate: the edits over the words said, an exact fraction
print(f"word error rate {error_rate(said, taken, cells)}")

# the script proves its cost is reached: checked in one pass, with no table
checked = refusal(lambda: script.check(said, taken))
print(f"checked against the two lines: {checked}")
swapped = refusal(lambda: script.check(taken, said))
print(f"checked with the two lines changed round: {swapped}")
# a forged script, every word kept, is refused at the first two words that differ
forged = Script("edit", [("keep", len(said))])
keeps_all = refusal(lambda: forged.check(said, taken))
print(f"a script that keeps all {len(said)}: {keeps_all}")
# one cell fewer than the table has is refused before any work
fewer = refusal(lambda: edit_distance(said, taken, cells - 1))
print(f"with {cells - 1} cells stated: {fewer}")

# a script has one text, and a digest of it; only that text is read back
text = script.text()
print(" | ".join(text.rstrip().split("\n")))
back = Script.read(text)
digest = script.digest()
same = str(back.digest() == digest).lower()
print(f"digest {digest[:16]}, read back from its text the same: {same}")

# tokens are compared whole: letters, and two words cut two ways
letters = edit_script(list("kitten"), list("sitting"), 56)
runs = ", ".join(f"{step} {count}" for step, count in letters.runs)
print(f"kitten to sitting by letters: {letters.cost} ({runs})")
as_words = edit_distance(["ab", "c"], ["a", "bc"], 9)
as_letters = edit_distance(list("abc"), list("abc"), 16)
print(f'"ab c" against "a bc": {as_words} as words, {as_letters} as letters')
# the rate can pass 1: one word said, three taken down
rate = error_rate(["a"], ["b", "c", "d"], 8)
print(f"one word said, three taken down: rate {rate}")
