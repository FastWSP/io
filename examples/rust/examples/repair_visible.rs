use fastwsp::know::read::{grade, RuleList};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};
use fastwsp::search::repair::{visible, Move};
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let spec = RuleList::from_rules(&t.rules, t.default.unwrap(), 3, 3)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let bias = plant(&t.reference, Fault::OutputBias { row: 0 })?;
    let swapped = plant(&t.reference, Fault::SwappedOutputs { rows: (1, 2) })?;
    let faults = [
        ("hot_unit", hot),
        ("output_bias", bias),
        ("swapped_outputs", swapped),
    ];
    for (name, faulty) in &faults {
        let before = grade(&spec, faulty, &t.domain)?.0;
        match visible(faulty, &spec, &t.domain)? {
            Some((net, Some(Move::Program(program)))) => {
                let after = grade(&spec, &net, &t.domain)?.0;
                println!("{name}: agreement {before} -> {after}, by the program");
                println!("{program}");
            }
            _ => println!("{name}: agreement {before}, not repaired"),
        }
    }
    Ok(())
}
