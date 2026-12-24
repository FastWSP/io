use fastwsp::ground::align::{common_length, diff_script, edit_script, Kind, Script, Step};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// a script's runs, written out
fn written(script: &Script) -> String {
    let runs: Vec<String> = script
        .runs()
        .iter()
        .map(|(step, count)| format!("{} {count}", step.name()))
        .collect();
    runs.join(", ")
}

fn main() -> Result<(), fastwsp::Error> {
    // two drafts of a recipe card: the lines are the tokens, each compared whole
    let before = [
        "weigh the flour",
        "warm the milk",
        "add the yeast",
        "knead ten minutes",
        "rest an hour",
        "bake",
    ];
    let after = [
        "weigh the flour",
        "warm the water",
        "add the yeast",
        "add the salt",
        "knead ten minutes",
        "rest an hour",
        "shape",
        "bake",
    ];
    // the caller states the table it allows: a cell for each pair of positions, ends included
    let cells = ((before.len() + 1) * (after.len() + 1)) as u64;
    let common = common_length(&before, &after, cells)?;
    let sizes = format!("{} lines before, {} after", before.len(), after.len());
    println!("{sizes}: {common} in common, in their order");

    // the script read against the two drafts: a line kept, a line put in (+), a line taken out (-)
    let script = diff_script(&before, &after, cells)?;
    let (mut i, mut j) = (0, 0);
    for &(step, count) in script.runs() {
        for _ in 0..count {
            let (mark, line) = match step {
                Step::Insert => ("+", after[j]),
                Step::Delete => ("-", before[i]),
                _ => (" ", before[i]),
            };
            println!("  {mark} {line}");
            if step != Step::Insert {
                i += 1;
            }
            if step != Step::Delete {
                j += 1;
            }
        }
    }
    // its cost is the two lengths less twice what it keeps:
    // the longest common subsequence gives the shortest script
    let moves = format!(
        "{} taken out, {} put in",
        script.deleted(),
        script.inserted()
    );
    let formula = format!("{} + {} - 2 x {}", before.len(), after.len(), script.kept());
    let total = (before.len() + after.len()) as u64 - 2 * script.kept();
    println!("cost {}: {moves}; {formula} = {total}", script.cost());

    // checked in one pass with no table:
    // the kept lines are common to both, in order, and the cost is reached
    let checked = refusal(script.check(&before, &after));
    println!("checked against the two drafts: {checked}");
    let twice = refusal(script.check(&before, &before));
    println!("checked against the first draft twice: {twice}");
    // a script of this kind has no substitution, and says its kind in its text
    let substituted = refusal(Script::new(
        Kind::Diff,
        &[(Step::Keep, 1), (Step::Substitute, 1)],
    ));
    println!("a diff with a substitution: {substituted}");
    let text = script.text();
    let lines: Vec<&str> = text.trim_end().split('\n').collect();
    println!("{}", lines.join(" | "));

    // with substitutions allowed the same change costs less:
    // a substitution is a line taken out and a line put in
    let edit = edit_script(&before, &after, cells)?;
    let as_edits = format!("cost {} ({})", edit.cost(), written(&edit));
    println!(
        "as edits: {as_edits}, against {} with none substituted",
        script.cost()
    );

    // letters as tokens, and of several shortest scripts always the same one
    let first: Vec<char> = "ABCABBA".chars().collect();
    let second: Vec<char> = "CBABAC".chars().collect();
    let letters = diff_script(&first, &second, 56)?;
    let shared = format!("{} letters in common", common_length(&first, &second, 56)?);
    println!(
        "ABCABBA to CBABAC: {shared}, cost {} ({})",
        letters.cost(),
        written(&letters)
    );
    let turned = diff_script(&["a", "b"], &["b", "a"], 9)?;
    println!("a b to b a: {}", written(&turned));
    // one cell fewer than the table has is refused before any work
    let fewer = refusal(common_length(&before, &after, cells - 1));
    println!("with {} cells stated: {fewer}", cells - 1);
    Ok(())
}
