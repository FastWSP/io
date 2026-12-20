use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::know::bound::decision_safe;
use fastwsp::make::data::from_rule;

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let x = [7, 7, 4].map(Rational::integer);
    println!(
        "fuel 7, load 7, dist 4: {}",
        t.classes[decide(&t.reference, &x)?]
    );
    for delta in [Rational::new(1, 1000)?, Rational::new(1, 500)?] {
        let safe = decision_safe(&t.reference, &x, &delta)?;
        let word = if safe { "safe" } else { "not proven safe" };
        println!("every weight moved by up to {delta}: {word}");
    }
    Ok(())
}
