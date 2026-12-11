use fastwsp::ground::num::Rational;
use fastwsp::measure::stat::{offer, random_pick, random_pick_cases};

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::new(1, 5)?;
    for k in [1, 2, 4, 8] {
        let (any, pick) = (offer(&q, k)?, random_pick(&q, k)?);
        println!("k = {k}: a right one among them {any}, a random pick right {pick}");
    }
    let cases = random_pick_cases(&[(1, 4), (2, 4), (0, 3)])?;
    println!("cases of 1 right in 4, 2 in 4, 0 in 3: a random pick right {cases}");
    Ok(())
}
