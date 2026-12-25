use fastwsp::know::infer::{horn_check, horn_closure, HornClosure, HornRules};
use std::collections::HashMap;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // what a kitchen can make tonight: the atoms are numbers, and the names are the caller's
    let mut names = vec!["flour", "water", "yeast", "oven", "dough", "bread", "toast"];
    names.extend(["eggs", "cake", "starter"]);
    let at: HashMap<&str, u32> = names.iter().zip(0..).map(|(&n, i)| (n, i)).collect();
    // a rule: if every atom of the body follows, the head follows; a fact has an empty body
    let rule = |head: &str, body: &[&str]| (body.iter().map(|b| at[b]).collect(), at[head]);

    // four facts; dough by one rule, handed in twice and once with an atom repeated; bread by
    // two; a cake that needs eggs; a starter that is fed from itself; and toast, last
    let given: Vec<(Vec<u32>, u32)> = vec![
        rule("flour", &[]),
        rule("water", &[]),
        rule("yeast", &[]),
        rule("oven", &[]),
        rule("dough", &["water", "flour"]),
        rule("dough", &["flour", "water", "flour"]),
        rule("bread", &["dough", "yeast", "oven"]),
        rule("bread", &["dough", "oven"]),
        rule("cake", &["eggs", "flour", "oven"]),
        rule("starter", &["flour", "water", "starter"]),
        rule("toast", &["bread"]),
    ];
    let atoms = names.len() as u32;
    let rules = HornRules::new(atoms, &given)?;
    // one form: each body ascending, the rules ascending by head and then body, no repeats, so
    // the order they are handed in changes nothing, to the byte; a rule's index is its place
    let backwards: Vec<_> = given.iter().rev().cloned().collect();
    let again = HornRules::new(atoms, &backwards)?;
    let same = again.digest() == rules.digest();
    let (handed, formed) = (given.len(), rules.len());
    println!("{handed} rules handed in, {formed} in one form; in reverse the same: {same}");

    // a rule written with the names: its head, and the body it follows from
    let written = |index: usize| {
        let (body, head) = rules.rule(index).expect("a rule of the list");
        let body: Vec<&str> = body.iter().map(|&b| names[b as usize]).collect();
        let from = if body.is_empty() {
            String::new()
        } else {
            format!(" from {}", body.join(", "))
        };
        format!("{}{from}", names[head as usize])
    };
    for index in 0..rules.len() {
        println!("  {index}: {}", written(index));
    }

    // what follows, a round at a time: round 1 the facts, and each round every head whose
    // body is in the rounds before it; an atom's stage is its round, and its reason the
    // least rule that gives it there
    let closure = horn_closure(&rules);
    let mut told = Vec::new();
    for a in closure.derived() {
        let stage = closure.stage(a)?;
        let reason = closure.reason(a)?.expect("it follows");
        told.push(format!("{} {stage} by {reason}", names[a as usize]));
    }
    let told = told.join(", ");
    println!("what follows, each at its stage by its reason:\n  {told}");
    // the atoms that follow are closed under the rules: that is why no other atom follows, and
    // a rule whose body holds its own head gives it only once it follows by another
    let mut left = Vec::new();
    for a in 0..atoms {
        if !closure.follows(a)? {
            left.push(names[a as usize]);
        }
    }
    println!("what does not: {}", left.join(", "));
    // a derivation: the reason of the atom and of every atom it rests on, by stage
    let steps: Vec<String> = closure
        .derivation(&rules, at["toast"])?
        .iter()
        .map(|r| r.to_string())
        .collect();
    println!("toast is derived by the rules {}", steps.join(" "));

    // the check reads the rules and a closure, never makes one, and accepts one closure alone
    println!("checked: {}", refusal(horn_check(&rules, &closure)));
    let fewer = HornRules::new(atoms, &given[..given.len() - 1])?;
    let short = horn_closure(&fewer);
    let shorted = refusal(horn_check(&rules, &short));
    println!("without the toast rule:\n  {shorted}");
    // more rules lose no atom and raise no stage: with eggs bought, the cake follows too
    let mut bought = given.clone();
    bought.push(rule("eggs", &[]));
    let more = horn_closure(&HornRules::new(atoms, &bought)?);
    let mut kept = true;
    for a in closure.derived() {
        kept &= more.follows(a)? && more.stage(a)? <= closure.stage(a)?;
    }
    let cake = more.stage(at["cake"])?;
    println!("with eggs bought: cake at stage {cake}; no atom lost, no stage raised: {kept}");

    // each value has one form in bytes: a header line, then 4-byte numbers, little-endian
    let data = closure.bytes();
    let read = HornClosure::read(&data)?;
    let back = read.digest() == closure.digest();
    let (size, bytes) = (rules.bytes().len(), data.len());
    println!("rules {size} bytes, closure {bytes}, read back the same: {back}");
    let (first, second) = (rules.digest(), closure.digest());
    println!("  digests {} and {}", &first[..16], &second[..16]);
    // an atom past the last is refused, a head or a body atom alike
    let past = refusal(HornRules::new(atoms, &[(vec![10], 0)]));
    println!("a body atom 10: {past}");
    Ok(())
}
