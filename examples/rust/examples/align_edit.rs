use fastwsp::ground::align::{edit_distance, edit_script, error_rate, Kind, Script, Step};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a line of a harbour log as it was said, and as it was taken down: the words are the tokens
    let said: Vec<&str> = "the tide turned at nine and the boats came in before dark"
        .split(' ')
        .collect();
    let taken: Vec<&str> = "the tide turned at night and boats came in well before dark"
        .split(' ')
        .collect();
    // the caller states the table it allows: a cell for each pair of positions, ends included
    let cells = ((said.len() + 1) * (taken.len() + 1)) as u64;
    let least = edit_distance(&said, &taken, cells)?;
    let sizes = format!("{} words said, {} taken down", said.len(), taken.len());
    println!("{sizes}: {least} edits at the least, in a table of {cells} cells");

    // a script holds steps and no word: read against the two lines, each run names its words
    let script = edit_script(&said, &taken, cells)?;
    let (mut i, mut j) = (0, 0);
    for &(step, count) in script.runs() {
        let n = count as usize;
        let words = match step {
            Step::Substitute => format!(
                "{} -> {}",
                said[i..i + n].join(" "),
                taken[j..j + n].join(" ")
            ),
            Step::Insert => taken[j..j + n].join(" "),
            _ => said[i..i + n].join(" "),
        };
        println!("  {} {count}: {words}", step.name());
        if step != Step::Insert {
            i += n;
        }
        if step != Step::Delete {
            j += n;
        }
    }
    println!(
        "kept {}, substituted {}, deleted {}, inserted {}: cost {}",
        script.kept(),
        script.substituted(),
        script.deleted(),
        script.inserted(),
        script.cost()
    );
    // the word error rate: the edits over the words said, an exact fraction
    println!("word error rate {}", error_rate(&said, &taken, cells)?);

    // the script proves its cost is reached: checked in one pass, with no table
    let checked = refusal(script.check(&said, &taken));
    println!("checked against the two lines: {checked}");
    let swapped = refusal(script.check(&taken, &said));
    println!("checked with the two lines changed round: {swapped}");
    // a forged script, every word kept, is refused at the first two words that differ
    let forged = Script::new(Kind::Edit, &[(Step::Keep, said.len() as u64)])?;
    let keeps_all = refusal(forged.check(&said, &taken));
    println!("a script that keeps all {}: {keeps_all}", said.len());
    // one cell fewer than the table has is refused before any work
    let fewer = refusal(edit_distance(&said, &taken, cells - 1));
    println!("with {} cells stated: {fewer}", cells - 1);

    // a script has one text, and a digest of it; only that text is read back
    let text = script.text();
    let lines: Vec<&str> = text.trim_end().split('\n').collect();
    println!("{}", lines.join(" | "));
    let back = Script::read(&text)?;
    let digest = script.digest();
    let same = back.digest() == digest;
    println!(
        "digest {}, read back from its text the same: {same}",
        &digest[..16]
    );

    // tokens are compared whole: letters, and two words cut two ways
    let kitten: Vec<char> = "kitten".chars().collect();
    let sitting: Vec<char> = "sitting".chars().collect();
    let letters = edit_script(&kitten, &sitting, 56)?;
    let runs: Vec<String> = letters
        .runs()
        .iter()
        .map(|(step, count)| format!("{} {count}", step.name()))
        .collect();
    println!(
        "kitten to sitting by letters: {} ({})",
        letters.cost(),
        runs.join(", ")
    );
    let as_words = edit_distance(&["ab", "c"], &["a", "bc"], 9)?;
    let as_letters = edit_distance(&['a', 'b', 'c'], &['a', 'b', 'c'], 16)?;
    println!("\"ab c\" against \"a bc\": {as_words} as words, {as_letters} as letters");
    // the rate can pass 1: one word said, three taken down
    let rate = error_rate(&["a"], &["b", "c", "d"], 8)?;
    println!("one word said, three taken down: rate {rate}");
    Ok(())
}
