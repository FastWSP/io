use std::cmp::Ordering;

use fastwsp::ground::num::Rational;
use fastwsp::measure::stat::{depth, width};

fn main() -> Result<(), fastwsp::Error> {
    let (q, k) = (Rational::new(1, 5)?, 4);
    let w = width(&q, k)?;
    println!("width, {k} fresh candidates: {w}");
    for rho in [
        Rational::new(1, 10)?,
        Rational::new(1, 5)?,
        Rational::new(3, 10)?,
    ] {
        let d = depth(&q, &rho, k)?;
        let word = match d.cmp(&w) {
            Ordering::Greater => "above width",
            Ordering::Equal => "equal",
            Ordering::Less => "below width",
        };
        println!("depth, 1 revised {} times, rho {rho}: {d}, {word}", k - 1);
    }
    Ok(())
}
