use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::measure::stat::selection_gain;

fn main() -> Result<(), fastwsp::Error> {
    for k in [1, 2, 4, 8, 16] {
        let (gain, bound) = selection_gain(k, &Rational::new(3, 4)?, 128, 400, Seed(20261204))?;
        println!(
            "best of {k}: false gain {gain} = {:.4}, bound {bound:.4}",
            gain.to_f64()
        );
    }
    Ok(())
}
