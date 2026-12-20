use fastwsp::ground::seed::Seed;
use fastwsp::know::read::{by_structure, RuleList};
use fastwsp::law::sym::symmetric_copy;
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};

fn show(reading: Option<RuleList>) -> String {
    reading.map_or_else(|| "no reading".to_string(), |r| r.to_string())
}

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let reading = by_structure(&t.reference)?;
    println!("{}", show(reading.clone()));
    let copy = symmetric_copy(&t.reference, Seed(20261204))?;
    let same = by_structure(&copy)? == reading;
    println!(
        "symmetric copy: {}",
        if same {
            "the same reading"
        } else {
            "another reading"
        }
    );
    println!("outputs 1 and 2 swapped:");
    println!(
        "{}",
        show(by_structure(&plant(
            &t.reference,
            Fault::SwappedOutputs { rows: (1, 2) }
        )?)?)
    );
    println!(
        "hot unit 3: {}",
        show(by_structure(&plant(
            &t.reference,
            Fault::HotUnit { unit: 3 }
        )?)?)
    );
    Ok(())
}
