use fastwsp::ground::net::{decide, Mode};
use fastwsp::ground::num::Rational;
use fastwsp::law::table::{AgreementFold, Filter, Keep, Outcome, Role};
use fastwsp::make::data::{from_rule, ObservedFold, Points};
use fastwsp::make::fault::{plant, Fault};

fn main() -> Result<(), fastwsp::Error> {
    // what a fold keeps is declared when it is made, and it counts every item it saw; a policy is
    // a value, written and read as text
    let d5 = from_rule("D5", None)?;
    let Points::Classes(points) = &d5.points else {
        return Ok(());
    };
    let faulty = plant(&d5.reference, Fault::OutputBias { row: 1 })?;
    let wrong = Keep::Only(Filter {
        outcome: Some(Outcome::Wrong),
        ..Filter::default()
    });
    for keep in [Keep::All, wrong, "only class 1".parse()?] {
        let mut fold = AgreementFold::new(faulty.clone(), Mode::Exact, keep)?;
        fold.add_all(points)?;
        let (kept, seen) = (fold.kept(), fold.seen());
        println!(
            "{keep}: kept {kept} of {seen}, decided right {}",
            fold.result()?
        );
    }

    // the k commonest (Misra & Gries): a count seen more than seen / (k + 1) times still holds a place
    let n = Rational::integer;
    let classes = ["no".to_string(), "yes".to_string()];
    let domain = [vec![n(0), n(1), n(2), n(3)]];
    let stream: Vec<_> = (0..30)
        .map(|i| {
            if i % 3 > 0 {
                (vec![n(0)], 1)
            } else {
                (vec![n(i % 4)], 0)
            }
        })
        .collect();
    for keep in [Keep::All, Keep::Commonest(2)] {
        let mut fold = ObservedFold::new(&domain, &classes, keep)?;
        fold.add_all(&stream, Role::Aim)?;
        let r = fold.result()?;
        let mut answers = Vec::new();
        for v in 0..4 {
            answers.push(format!("{v} {}", classes[decide(&r.reference, &[n(v)])?]));
        }
        let kept = format!("kept {} of {}", fold.kept(), fold.seen());
        println!(
            "{keep}: {kept}, ceiling {}, slack {}; {}",
            r.ceiling,
            r.slack,
            answers.join(", ")
        );
    }

    // a fold takes only the policies that mean something for its items
    let report = Keep::Only(Filter {
        role: Some(Role::Report),
        ..Filter::default()
    });
    for e in [
        AgreementFold::new(faulty, Mode::Exact, Keep::Last(3)).err(),
        ObservedFold::new(&domain, &classes, "only outcome right".parse()?).err(),
        ObservedFold::new(&domain, &classes, report).err(),
    ]
    .into_iter()
    .flatten()
    {
        println!("{} {e}", e.name());
    }
    Ok(())
}
