use fastwsp::ground::net::{decide_or_abstain, Mode, Network};
use fastwsp::ground::num::Rational;
use fastwsp::law::table::Keep;
use fastwsp::make::data::{from_rule, Points};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::stat::{selective, selective_paired, SelectiveFold, SelectivePairedFold};

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    let moved = plant(&d5.reference, Fault::OutputBias { row: 0 })?;
    let Points::Classes(points) = &d5.points else {
        unreachable!("D5 has classes")
    };
    let key: Vec<usize> = points.iter().map(|(_, y)| *y).collect();
    let answer =
        |net: &Network<Rational>, margin: i128| -> Result<Vec<Option<usize>>, fastwsp::Error> {
            let margin = Rational::integer(margin);
            points
                .iter()
                .map(|(x, _)| decide_or_abstain(net, x, &margin, Mode::Exact))
                .collect()
        };
    let (truck, moved_0, moved_2) = (
        answer(&d5.reference, 0)?,
        answer(&moved, 0)?,
        answer(&moved, 2)?,
    );
    for (name, margin, answers) in [
        ("the truck", 0, &truck),
        ("one bias moved", 0, &moved_0),
        ("one bias moved", 2, &moved_2),
    ] {
        let s = selective(answers, &key)?;
        let risk = s.risk.map_or("None".to_string(), |r| r.to_string());
        println!(
            "{name}, margin {margin}: right {}, wrong {}, asked {}; coverage {}, risk {risk}",
            s.right, s.wrong, s.asked, s.coverage
        );
    }
    let (wins, losses) = selective_paired(&moved_2, &moved_0, &key)?;
    println!("one bias moved, margin 2 against margin 0: {wins} won, {losses} lost");

    // as folds the caller holds: the items pass through one at a time,
    // and only the counts stay
    let mut fold = SelectiveFold::new(Keep::All)?;
    let mut paired = SelectivePairedFold::new(Keep::All)?;
    for ((a, b), y) in moved_2.iter().zip(&moved_0).zip(&key) {
        fold.add(*a, *y)?;
        paired.add(*a, *b, *y)?;
    }
    let (s, (wins, losses)) = (fold.result()?, paired.result()?);
    let risk = s.risk.map_or("None".to_string(), |r| r.to_string());
    print!("as folds, margin 2: coverage {}, risk {risk}; ", s.coverage);
    println!("against margin 0: {wins} won, {losses} lost");
    Ok(())
}
