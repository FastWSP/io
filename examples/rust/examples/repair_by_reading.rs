use fastwsp::know::read::{by_structure, grade, RuleList};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};
use fastwsp::search::repair::{from_reading, invisible, Move};
use fastwsp::Error;

fn show(how: &Move) -> String {
    match how {
        Move::Outputs(order) => format!("outputs {order:?}"),
        Move::Inputs(order) => format!("inputs {order:?}"),
        Move::Program(program) => program.clone(),
    }
}

fn main() -> Result<(), Error> {
    let t = from_rule("D5", None)?;
    let spec = RuleList::from_rules(&t.rules, t.default.unwrap(), 3, 3)?;
    let swapped = plant(&t.reference, Fault::SwappedOutputs { rows: (0, 1) })?;
    let cycle = plant(&swapped, Fault::SwappedOutputs { rows: (1, 2) })?;
    println!("agreement {}, read as", grade(&spec, &cycle, &t.domain)?.0);
    println!("{}", by_structure(&cycle)?.unwrap());

    let repairs = [
        ("invisible", invisible(&cycle, &spec, &t.domain)?),
        ("from_reading", from_reading(&cycle, &spec, &t.domain)?),
    ];
    for (name, repaired) in repairs {
        match repaired {
            Some((_, Some(how))) => println!("{name}: {}", show(&how)),
            _ => println!("{name}: not repaired"),
        }
    }
    Ok(())
}
