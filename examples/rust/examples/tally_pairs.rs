use fastwsp::ground::tally::{check_pairs, PairFold};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a bakery's till roll for one morning, each item as it was rung up, in four baskets
    let baskets = vec![
        vec!["bread", "butter", "jam"],
        vec!["bread", "milk"],
        vec!["milk", "bread", "butter"],
        vec!["jam", "bread", "butter", "milk"],
    ];
    let shown: Vec<String> = baskets.iter().map(|basket| basket.join(" ")).collect();
    println!("the roll: {}", shown.join(" | "));

    // two items pair when the second is rung up at most 2 places after the first; a cut where
    // a basket ends, so that no pair runs from one customer's basket to the next
    let fold = |parts: &[Vec<&str>], budget: u32| -> Result<PairFold, fastwsp::Error> {
        let mut f = PairFold::new(2, budget)?;
        for (i, part) in parts.iter().enumerate() {
            if i > 0 {
                f.cut()?;
            }
            f.push(part)?;
        }
        Ok(f)
    };
    let day = fold(&baskets, 100)?;
    let ones: Vec<String> = day
        .ones()
        .iter()
        .map(|(item, n)| format!("{item} {n}"))
        .collect();
    let (items, cuts) = (day.tokens(), day.cuts());
    println!("{items} items, {cuts} cuts: {}", ones.join(", "));
    let said: Vec<String> = day
        .pairs()
        .iter()
        .filter(|(_, _, n)| *n > 1)
        .map(|(first, second, n)| format!("{first} then {second} {n}"))
        .collect();
    println!("paired more than once: {}", said.join(", "));
    // a pair is in the order the items were rung up
    println!("butter then bread: {}", day.pair("butter", "bread"));

    // uncut, each item pairs with the 2 before it, the first two with fewer
    let mut roll = PairFold::new(2, 100)?;
    roll.push(&baskets.concat())?;
    let total = |f: &PairFold| f.pairs().iter().map(|(_, _, n)| n).sum::<u64>();
    let (cut, uncut) = (total(&day), total(&roll));
    println!("pairs in all: {cut} in the baskets, {uncut} on the roll uncut");
    let after = roll.pair("butter", "bread");
    println!("  butter then bread uncut: {after}");

    // two tills, the first two baskets at one and the last two at the other: folded apart and
    // merged with a cut between, they are the morning's fold, to the byte
    let mut first = fold(&baskets[..2], 100)?;
    let second = fold(&baskets[2..], 100)?;
    first.cut()?;
    first.merge(&second)?;
    let same = first.digest() == day.digest();
    println!("two tills merged, a cut between, the same fold: {same}");
    // merged with no cut, milk ends one basket and begins the next, and pairs with itself
    let mut joined = fold(&baskets[..2], 100)?;
    joined.merge(&second)?;
    let twice = joined.pair("milk", "milk");
    println!("merged with no cut: milk then milk {twice}");

    // the budget counts distinct items and distinct pairs; at 12, the fourth basket would make
    // 13, and is refused whole, the fold left as it was; the words are the refusal's own,
    // which speak of evaluations, and the number it carries is the budget
    let mut small = fold(&baskets[..3], 12)?;
    small.cut()?;
    println!("a budget of 12: {}", refusal(small.push(&baskets[3])));
    let (items, entries) = (small.tokens(), small.entries());
    println!("  the fold as it was: {items} items, {entries} entries");

    // its bytes are ledger fields, and the budget is not among them: read takes one of its
    // own, and checks the bytes' form, not their truth
    let data = day.bytes();
    let read = PairFold::read(&data, 100)?;
    let digest = day.digest();
    println!("{} bytes, digest {}", data.len(), &digest[..16]);
    println!("  read back the same: {}", read.digest() == digest);
    let short = refusal(PairFold::read(&data, 12));
    println!("  read with a budget of 12: {short}");

    // the checker counts the roll again from its marks, each an item or a cut, and compares
    let marks_of = |parts: &[Vec<&str>]| {
        let mut marks: Vec<Option<String>> = Vec::new();
        for (i, part) in parts.iter().enumerate() {
            if i > 0 {
                marks.push(None);
            }
            marks.extend(part.iter().map(|item| Some(item.to_string())));
        }
        marks
    };
    let marks = marks_of(&baskets);
    println!("checked against the roll: {}", check_pairs(&marks, 2, &day));
    println!("  at a reach of 3: {}", check_pairs(&marks, 3, &day));
    // the last two baskets rung up as one
    let mut parts = baskets[..2].to_vec();
    parts.push(baskets[2..].concat());
    let three = check_pairs(&marks_of(&parts), 2, &day);
    println!("  the last two baskets as one: {three}");
    Ok(())
}
