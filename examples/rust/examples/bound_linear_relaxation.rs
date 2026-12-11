use fastwsp::ground::num::Rational;
use fastwsp::know::bound::{interval, linear};
use fastwsp::make::data::from_rule;

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    let cube = [(Rational::integer(0), Rational::integer(7)); 3];
    let (int, lin) = (interval(&t.reference, &cube)?, linear(&t.reference, &cube)?);
    for ((name, (a, b)), (c, d)) in t.classes.iter().zip(&int).zip(&lin) {
        println!("{name}: interval [{a}, {b}], linear [{c}, {d}]");
    }
    Ok(())
}
