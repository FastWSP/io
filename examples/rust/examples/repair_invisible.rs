use fastwsp::know::read::{grade, RuleList};
use fastwsp::make::data::from_rule;
use fastwsp::make::fault::{plant, Fault};
use fastwsp::search::repair::{invisible, invisible_candidates, Move};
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
    let swapped = plant(&t.reference, Fault::SwappedOutputs { rows: (1, 2) })?;
    for (net, how) in invisible_candidates(&swapped)? {
        let agreement = grade(&spec, &net, &t.domain)?.0;
        println!("{}: agreement {agreement}", show(&how));
    }

    let mirrored = plant(&t.reference, Fault::MirroredInputs { columns: (0, 2) })?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let faults = [
        ("swapped_outputs", swapped),
        ("mirrored_inputs", mirrored),
        ("hot_unit", hot),
    ];
    for (name, faulty) in &faults {
        match invisible(faulty, &spec, &t.domain)? {
            Some((_, Some(how))) => println!("{name}: {}", show(&how)),
            _ => println!("{name}: not repaired"),
        }
    }
    Ok(())
}
