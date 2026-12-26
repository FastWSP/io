use fastwsp::ground::num::{log2_fixed, Rational};

fn main() -> Result<(), fastwsp::Error> {
    // the binary logarithm in fixed point, by integers alone:
    // r <= floor(log2(x) * 2^f) <= r + 1, on every platform
    let f = 16;
    let xs = [
        Rational::integer(10),
        Rational::integer(8),
        Rational::new(3, 4)?,
        Rational::new(1, 1000)?,
        Rational::integer(1 << 100),
    ];
    for x in &xs {
        let r = log2_fixed(x, f)?;
        let exact = Rational::new(r, 1 << f)?;
        let about = r as f64 / (1u64 << f) as f64;
        println!("log2({x}) at {f} places: {r}, that is {exact} or about {about:.6}");
    }
    // a power of two comes out exactly, at any number of places up to 48
    let eighth = log2_fixed(&Rational::new(1, 8)?, 48)?;
    println!("log2(1/8) at 48 places: {eighth} = {}", -3i128 << 48);
    for (x, places) in [(0, 16), (5, 49)] {
        if let Err(e) = log2_fixed(&Rational::integer(x), places) {
            println!("log2({x}) at {places} places: {} {e}", e.name());
        }
    }
    Ok(())
}
