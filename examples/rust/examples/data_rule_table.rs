use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::make::build::{Comparison, Relation, Rule};
use fastwsp::make::data::{from_rule, from_rules, Points};

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    let d5 = from_rule("D5", None)?;
    let d1 = from_rule("D1", Some(Seed(20261204)))?;
    let sum = Comparison {
        coefficients: vec![q(1), q(1)],
        relation: Relation::Ge,
        rhs: q(5),
    };
    let rule = Rule {
        comparisons: vec![sum],
        action: 1,
    };
    let own = from_rules(&[rule], 0, 2, &vec![(0..4).map(q).collect(); 2])?;
    for t in [&d5, &d1, &own] {
        let Points::Classes(points) = &t.points else {
            continue;
        };
        let right = points
            .iter()
            .filter(|(x, y)| decide(&t.reference, x).ok() == Some(*y))
            .count();
        println!(
            "{}: {} -> {}",
            t.name,
            t.features.join(", "),
            t.classes.join(", ")
        );
        println!("  reference right on {right} of {}", points.len());
    }
    if let Points::Classes(points) = &d1.points {
        if let Some((x, _)) = points.iter().find(|(_, y)| *y == 1) {
            println!("D1 with seed 20261204 says yes from x = {}", x[0]);
        }
    }
    Ok(())
}
