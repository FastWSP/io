use fastwsp::ground::num::Rational;
use fastwsp::measure::score::{check_confusion, confusion, Confusion};
use std::collections::HashMap;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// a share is an exact fraction, or none where its denominator is 0, never 0
fn share(x: Option<Rational>) -> String {
    x.map_or("none".to_string(), |x| x.to_string())
}

fn main() -> Result<(), fastwsp::Error> {
    // a sorter at a recycling yard, checked against a person sorting the same items by hand:
    // the classes are numbers from 0, and the names are the caller's
    let names = ["paper", "glass", "tin", "foil", "card"];
    let at: HashMap<&str, usize> = names.iter().enumerate().map(|(i, &n)| (n, i)).collect();
    let labels = |words: &str| -> Vec<usize> { words.split(' ').map(|w| at[w]).collect() };

    // the morning's items and the afternoon's, each list in the order the items came
    let truth = labels("paper paper glass tin foil paper glass tin tin foil paper glass");
    let given = labels("paper glass glass tin paper paper glass tin paper tin paper glass");
    let mut morning = Confusion::new(names.len())?;
    let afternoon = confusion(&truth[6..], &given[6..], names.len())?;
    morning.add_all(&truth[..6], &given[..6])?;
    // a table of a stream cut anywhere is the merge of the tables of its parts
    let mut day = confusion(&truth, &given, names.len())?;
    morning.merge(&afternoon)?;
    let same = morning == day;
    println!("the morning merged with the afternoon is the day: {same}");
    // a row for each true class, a column for each class given: what agrees is the diagonal
    println!("true class, by the class given:");
    let head: String = names.iter().map(|name| format!("{name:>8}")).collect();
    println!("{}{head}", " ".repeat(9));
    for (t, name) in names.iter().enumerate() {
        let mut row = String::new();
        for g in 0..names.len() {
            row += &format!("{:>8}", day.count(t, g)?);
        }
        println!("  {name:<7}{row}");
    }
    // the share that agrees: with one class an item, it is precision, recall and F1 pooled
    let (items, agreed, pooled) = (day.items(), day.agreed(), share(day.pooled()));
    println!("{items} items, {agreed} agreed: pooled {pooled}");

    // each class by its counts: precision is the share of the items given it that truly are
    // it, recall the share of the items truly it that were given it, and F1 the items given it
    // rightly over the mean of the two counts; a share is none where it has nothing to count
    for (c, name) in names.iter().enumerate() {
        let k = day.class(c)?;
        let (precision, recall, f1) = (share(k.precision()), share(k.recall()), share(k.f1()));
        println!("  {name}: precision {precision}, recall {recall}, F1 {f1}");
    }
    // a mean over the classes, both ways: over those where the share is defined, and over
    // all of them, a share that is none counted as 0
    for (label, mean) in [("precision", day.mean_precision()?), ("F1", day.mean_f1()?)] {
        let (those, all) = (share(mean.over_defined()), mean.over_all());
        let ways = format!("over those {those}, over all {all}");
        let (defined, classes) = (mean.defined(), mean.classes());
        println!("mean {label}, defined for {defined} of {classes}: {ways}");
    }

    // the table has one form in bytes, ledger fields with a cell for each count above 0
    let data = day.bytes();
    let back = Confusion::read(&data)? == day;
    let (size, digest) = (data.len(), day.digest());
    let short = &digest[..16];
    println!("{size} bytes, digest {short}, read back the same: {back}");
    // the checker takes each item out of a copy of the claimed cells and builds no table
    let checked = check_confusion(&truth, &given, &day)?;
    let swapped = check_confusion(&given, &truth, &day)?;
    println!("checked: {checked}; with the two lists swapped: {swapped}");
    // a class is a number below the table's, and a refused call changes nothing
    println!("a sixth class: {}", refusal(day.add(names.len(), 0)));
    println!("  still {} items", day.items());
    Ok(())
}
