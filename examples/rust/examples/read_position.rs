use fastwsp::ground::seed::Seed;
use fastwsp::know::read::{by_position, by_structure, RuleList};
use fastwsp::law::sym::symmetric_copy;
use fastwsp::make::data::from_rule;

fn show(reading: Option<RuleList>) -> String {
    reading.map_or_else(|| "no reading".to_string(), |r| r.to_string())
}

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let reading = by_position(&t.reference);
    println!("{}", show(reading.clone()));
    let copy = symmetric_copy(&t.reference, Seed(20261204))?;
    println!("symmetric copy, by position: {}", show(by_position(&copy)));
    let same = by_structure(&copy)? == reading;
    println!(
        "symmetric copy, by structure: {}",
        if same { "the same reading" } else { "another" }
    );
    Ok(())
}
