use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::make::data::{feature_twin, from_rule, relabel_twin, Points};

fn main() -> Result<(), fastwsp::Error> {
    let d7 = from_rule("D7", None)?;
    let twins = [
        (relabel_twin(&d7, None)?, [5, 2]),
        (feature_twin(&d7, 0, 1)?, [2, 5]),
    ];
    for (t, x) in [(d7, [5, 2])].into_iter().chain(twins) {
        let Points::Classes(points) = &t.points else {
            continue;
        };
        let right = points
            .iter()
            .filter(|(p, y)| decide(&t.reference, p).ok() == Some(*y))
            .count();
        println!(
            "{}: {} -> {}",
            t.name,
            t.features.join(", "),
            t.classes.join(", ")
        );
        println!("  reference right on {right} of {}", points.len());
        let y = decide(&t.reference, &x.map(Rational::integer))?;
        println!(
            "  {} {}, {} {}: {}",
            t.features[0], x[0], t.features[1], x[1], t.classes[y]
        );
    }
    Ok(())
}
