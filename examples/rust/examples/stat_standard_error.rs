use fastwsp::ground::num::Rational;
use fastwsp::measure::stat::{se, se_paired, se_paired_variance, se_variance};

fn main() -> Result<(), fastwsp::Error> {
    let m = 128;
    for right in [102, 107] {
        let p = Rational::new(right, i128::from(m))?;
        println!(
            "{right} of {m} right: SE {}, squared {}",
            se(&p, m)?,
            se_variance(&p, m)?
        );
    }
    let (paired, squared) = (se_paired(7, 2, m)?, se_paired_variance(7, 2, m)?);
    println!("won 7, lost 2 of {m}: paired SE {paired}, squared {squared}");
    Ok(())
}
