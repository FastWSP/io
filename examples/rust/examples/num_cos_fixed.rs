use fastwsp::ground::num::{cos_fixed, Rational};

fn main() -> Result<(), fastwsp::Error> {
    // a cosine in fixed point from whole numbers, by the integer square root:
    // floor(|cos| * 2^f) with the dot's sign
    let (a, b) = ([3i128, 4, 0], [4i128, 3, 12]);
    let dot: i128 = a.iter().zip(&b).map(|(x, y)| x * y).sum();
    let na: i128 = a.iter().map(|x| x * x).sum();
    let nb: i128 = b.iter().map(|y| y * y).sum();
    for f in [8, 16, 62] {
        let c = cos_fixed(dot, na, nb, f)?;
        let exact = Rational::new(c, 1 << f)?;
        println!("cos at {f} places: {c}, that is {exact}");
    }
    println!("the real cosine is 24/65 = {:.12}", 24.0 / 65.0);
    println!("pointing apart: {}", cos_fixed(-dot, na, nb, 16)?);
    for (d, x, y, f) in [(0, 0, 25, 16), (30, 25, 25, 16)] {
        if let Err(e) = cos_fixed(d, x, y, f) {
            println!("dot {d}, norms {x} and {y}: {} {e}", e.name());
        }
    }
    Ok(())
}
