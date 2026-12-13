use fastwsp::ground::edit::apply;
use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::law::table::{agreement, majority_floor, score, AgreementFold, Keep};
use fastwsp::make::data::{from_rule, Points};
use fastwsp::make::fault::{plant, Fault};

fn main() {
    let d5 = from_rule("D5", None).unwrap();
    let Points::Classes(points) = &d5.points else {
        return;
    };
    let faulty = plant(&d5.reference, Fault::OutputBias { row: 1 }).unwrap();
    let right = agreement(&d5.reference, points, Mode::Exact).unwrap();
    let wrong = agreement(&faulty, points, Mode::Exact).unwrap();
    println!("agreement {right} {wrong}");
    println!("majority floor {}", majority_floor(points).unwrap());
    // as a fold the caller holds, the points pass through in any number of pieces
    let mut fold = AgreementFold::new(faulty, Mode::Exact, Keep::All).unwrap();
    fold.add_all(&points[..200]).unwrap();
    for (x, y) in &points[200..] {
        fold.add(x, *y).unwrap();
    }
    println!("as a fold {} of {}", fold.result().unwrap(), fold.seen());

    let d8 = from_rule("D8", Some(Seed(20261204))).unwrap();
    let Points::Values(values) = &d8.points else {
        return;
    };
    let rows: Vec<_> = values.iter().map(|(x, y)| (x.clone(), vec![*y])).collect();
    let bent = apply(&d8.reference, "L2.W[0, 3] = -20").unwrap();
    let right = score(&d8.reference, &rows).unwrap();
    println!("score {right} {}", score(&bent, &rows).unwrap());
}
