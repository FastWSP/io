use fastwsp::ground::wide::{check_fraction, check_nearest, WideInteger, WideRational};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let wide = |n: i128| WideInteger::new(n, 64);
    // a whole number to a whole power, by repeated products
    let power = |base: i128, n: u32| -> Result<WideInteger, fastwsp::Error> {
        let mut value = wide(1)?;
        for _ in 0..n {
            value = value.checked_mul(&wide(base)?)?;
        }
        Ok(value)
    };

    // a string of 40 lamps in series lights only when every lamp does, and each lights with a
    // chance of 0.98, read as the fraction it is, in lowest terms
    let lamp = WideRational::parse("0.98", 64)?;
    println!("a lamp lights with a chance of {lamp}");
    // the chance that the first 1, 2, … 40 of them all light, each exact
    let mut chances = vec![WideRational::parse("1", 64)?];
    for n in 1..=40 {
        let next = chances[n - 1].checked_mul(&lamp)?;
        chances.push(next);
    }
    let lit = &chances[40];
    let (top, bottom) = (lit.numerator(), lit.denominator());
    let (digits, under) = (top.to_string().len(), bottom.to_string().len());
    let sizes = format!("{digits} digits over {under}");
    let (high, low) = (top.bits(), bottom.bits());
    println!("all 40 lit: a chance of {sizes}, {high} and {low} bits");
    // its first six decimal places, by the division of two whole numbers
    let scaled = top.checked_mul(&wide(1_000_000)?)?;
    let places = scaled.div_rem(bottom)?.quotient;
    println!("  its first six places: 0.{places}");
    // a Rational holds two i128, and refuses what passes them
    println!("  as a Rational: {}", refusal(lit.to_rational()));

    // under a budget of 2 limbs a part, 22 lamps fit and the 23rd is refused; the words are
    // the refusal's own and speak of evaluations; the number is the budget
    let narrow = chances[22].with_budget(2)?;
    let limbs = narrow.denominator().limbs();
    println!("under 2 limbs: 22 lamps, {limbs} limbs");
    let more = refusal(narrow.checked_mul(&lamp));
    println!("  a 23rd lamp: {more}");

    // two chances that part in the fourth place, compared exactly: 40 lamps at 0.98 or 20 at
    // 0.96, since 0.98 · 0.98 is 0.9604
    let dimmer = WideRational::parse("0.96", 64)?;
    let mut twenty = WideRational::parse("1", 64)?;
    for _ in 0..20 {
        twenty = twenty.checked_mul(&dimmer)?;
    }
    let likelier = *lit > twenty;
    println!("40 at 0.98 likelier lit than 20 at 0.96: {likelier}");
    // the 40th lamp's share: the chance for 40 over the chance for 39, back in lowest terms
    let share = lit.checked_div(&chances[39])?;
    println!("the 40th lamp's share: {share}");

    // the checker multiplies and compares, and reduces nothing: the chance as written, 98^40
    // over 100^40, is the fraction; over 100^39 it is not
    let written = power(98, 40)?;
    let held = check_fraction(&written, &power(100, 40)?, lit)?;
    let short = check_fraction(&written, &power(100, 39)?, lit)?;
    println!("checked as 98^40 over 100^40: {held}; over 100^39: {short}");

    // the bytes are a line, the numerator's limbs and the denominator's; read takes a budget
    let data = lit.bytes();
    let read = WideRational::read(&data, 64)?;
    println!("{} bytes, digest {}", data.len(), &lit.digest()[..16]);
    println!("  read back the same: {}", read == *lit);
    let short = refusal(WideRational::read(&data, 3));
    println!("  read under 3 limbs: {short}");

    // the float nearest to a fraction, a tie going to the even one: one division of whole
    // numbers, and no float arithmetic on the way
    let near = lit.nearest_f64()?;
    println!("the nearest float to all 40 lit: {near}");
    println!("  to one lamp's chance: {}", lamp.nearest_f64()?);
    // the float whose bits are one more than the nearest's
    let above = f64::from_bits(near.to_bits() + 1);
    // the checker sets the chance between the midpoints to the float's two neighbours, by the
    // order of fractions: the float above is refused
    let (fit, past) = (check_nearest(lit, near)?, check_nearest(lit, above)?);
    println!("  checked: {fit}; the float above it: {past}");
    Ok(())
}
