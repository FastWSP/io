use fastwsp::ground::num::Rational;
use fastwsp::measure::sample::{check_proportion, proportion, proportion_at_least, Proportion};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a gardener sowed 30 beans of one kind, and 24 came up; two limits for the share of all
    // beans of that kind that come up hold the true share with a chance of at least 19 in 20,
    // whatever it is: alpha is 1/20, half of it on each side
    let (came, sown, alpha) = (24, 30, Rational::new(1, 20)?);
    // each end is a point of a grid and never rounded: the true limit lies less than a step
    // above the lower end and less than a step below the upper, so a finer pair lies inside
    let coarse = proportion(came, sown, &alpha, 8, 64)?;
    let fine = proportion(came, sown, &alpha, 16, 64)?;
    println!("{came} of {sown} came up; the limits for the share, alpha {alpha}:");
    let (low, high) = (coarse.lower, coarse.upper);
    println!("  on a grid of 256ths, from {low} to {high}");
    let (low, high) = (fine.lower, fine.upper);
    println!("  on a grid of 65536ths, from {low} to {high}");

    // whether the share is at least a stated one, decided exactly, with no grid
    let mut decided = Vec::new();
    for (a, b) in [(1, 2), (3, 5), (5, 8)] {
        let share = Rational::new(a, b)?;
        let yes = proportion_at_least(came, sown, &alpha, &share, 64)?;
        decided.push(format!("at least {share} {yes}"));
    }
    println!("{}", decided.join(", "));

    // the check sums the other side of each tail, and never calls the method; the lower end
    // moved a step of 1/256 either way, to 79/128 or to 39/64, is answered false
    let moved = |low| Proportion::new(came, sown, alpha, 8, low, coarse.upper);
    let up = moved(Rational::new(79, 128)?);
    let down = moved(Rational::new(39, 64)?);
    let mut checks = Vec::new();
    for claim in [&coarse, &up, &down] {
        checks.push(check_proportion(claim, 64)?);
    }
    let (held, higher, lower) = (checks[0], checks[1], checks[2]);
    println!("checked: {held}; a step higher: {higher}; a step lower: {lower}");

    // a budget of fewer limbs stops at a coarser grid, whose pair still holds the limits;
    // three limbs do not reach the first level and are refused, the message saying
    // evaluations where it counts limbs
    for limbs in [6, 4] {
        let short = proportion(came, sown, &alpha, 16, limbs)?;
        let ends = format!("{} bits, {} to {}", short.bits, short.lower, short.upper);
        let held = check_proportion(&short, 64)?;
        println!("{limbs} limbs: {ends}, checked: {held}");
    }
    let spent = refusal(proportion(came, sown, &alpha, 16, 3));
    println!("3 limbs: {spent}");

    // the lower end is 0 where none came up, and the upper end is 1 where all did
    for seen in [0, sown] {
        let ends = proportion(seen, sown, &alpha, 8, 64)?;
        println!("{seen} of {sown}: from {} to {}", ends.lower, ends.upper);
    }

    // the bytes: a line filled to 24, the two counts, then alpha and the two ends
    let bytes = coarse.bytes();
    let head = String::from_utf8_lossy(&bytes[..24]).trim_end().to_string();
    let (size, digest) = (bytes.len(), coarse.digest());
    println!("{size} bytes, \"{head}\", digest {}", &digest[..16]);

    // refused: more beans up than were sown, no chance left outside, and a grid past 64 bits
    println!("31 of 30: {}", refusal(proportion(31, sown, &alpha, 8, 64)));
    let none = Rational::integer(0);
    println!("alpha 0: {}", refusal(proportion(came, sown, &none, 8, 64)));
    let past = refusal(proportion(came, sown, &alpha, 65, 64));
    println!("65 bits: {past}");
    Ok(())
}
