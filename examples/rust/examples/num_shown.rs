use fastwsp::ground::num::{verify_reading, Rational, Shown, Side};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// what a checker says: that it holds, or its first reason
fn verdict(reasons: &[String]) -> String {
    match reasons.first() {
        Some(reason) => format!("fails: {reason}"),
        None => "holds".to_string(),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // an order for loaves of at least 0.54 kg, weighed on the bakery's old scale, which shows
    // one place, and on its new one, which shows two: a reading stands for every weight that
    // rounds to it, between two ends, and says of 0.54 only what both ends say
    let least = Rational::new(27, 50)?;
    for reading in ["0.5", "0.50", "0.54", "0.56"] {
        let s = Shown::read(reading)?;
        let (lo, hi, side) = (s.lo(), s.hi(), s.against(&least).as_str());
        println!("{reading} kg: {lo} to {hi}, against 0.54: {side}");
    }
    // a quarter kilo, rounded with ties to even, shows 0.2 and lies at its upper end
    let quarter = Shown::read("0.2")?;
    let side = quarter.against(&Rational::new(1, 4)?).as_str();
    let (lo, hi) = (quarter.lo(), quarter.hi());
    println!("0.2 kg: {lo} to {hi}, against 1/4: {side}");

    // each reading written back as its one decimal, and a weight already on its places
    let mut back = Vec::new();
    for d in ["007.10", "-0.0"] {
        back.push(format!("{d} as {}", Shown::read(d)?.decimal()));
    }
    let (back, placed) = (back.join(", "), Shown::new(least, 2)?.decimal());
    println!("written back: {back}; 27/50 at 2 places: {placed}");

    // the new scale's reading as bytes and their digest; the checker, which reads the text
    // itself, holds its ends and its side, and finds an upper end of 1/2
    let s = Shown::read("0.50")?;
    let (length, digest) = (s.bytes().len(), s.digest());
    println!("0.50: {length} bytes, digest {}", &digest[..16]);
    let check = |hi: &Rational| -> Result<String, fastwsp::Error> {
        let reasons = verify_reading("0.50", &least, s.lo(), hi, Side::Below)?;
        Ok(verdict(&reasons))
    };
    println!("  its reading checked: {}", check(s.hi())?);
    println!("  an upper end of 1/2: {}", check(&Rational::new(1, 2)?)?);

    // refused: a reading with a decimal comma, one of 37 digits, and a third at two places
    println!("0,5: {}", refusal(Shown::read("0,5")));
    println!("37 digits: {}", refusal(Shown::read(&"1".repeat(37))));
    println!("a third: {}", refusal(Shown::new(Rational::new(1, 3)?, 2)));
    Ok(())
}
