use fastwsp::ground::num::Rational;
use fastwsp::ground::tally::{check_association, check_enclosure, order, Association, PairFold};
use std::cmp::Ordering;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// a logarithm's two ends as decimals that hold them, the lower rounded down and the upper
// up; every end here is above 0
fn decimal(x: &Rational, up: bool) -> String {
    let (p, q) = (x.numerator(), x.denominator());
    let n = (p * 10000 + if up { q - 1 } else { 0 }) / q;
    format!("{}.{:04}", n / 10000, n % 10000)
}

fn ends((lo, hi): &(Rational, Rational)) -> String {
    let low = decimal(lo, false);
    if lo == hi {
        format!("exactly {low}")
    } else {
        format!("{low} to {}", decimal(hi, true))
    }
}

fn word(o: Ordering) -> &'static str {
    match o {
        Ordering::Less => "below",
        Ordering::Greater => "above",
        Ordering::Equal => "equal",
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // the parish magazine's notices, a cut between each so that no pair runs from one to the
    // next; a window of five words, as Church and Hanks set it, is a reach of 4 places
    let notices: Vec<Vec<&str>> = [
        "the jumble sale opens at ten in the village hall",
        "home made jam and home made cakes at the jumble sale",
        "bring your jumble to the hall before the sale on saturday",
    ]
    .iter()
    .map(|notice| notice.split(' ').collect())
    .collect();
    let mut fold = PairFold::new(4, 1000)?;
    for (i, notice) in notices.iter().enumerate() {
        if i > 0 {
            fold.cut()?;
        }
        fold.push(notice)?;
    }
    let sale = Association::of(&fold, "jumble", "sale")?;
    let (pair, jumble, said) = (sale.pair(), sale.first(), sale.second());
    let counts = format!("pair {pair}, jumble {jumble}, sale {said}");
    let (words, reach) = (sale.tokens(), sale.reach());
    println!("jumble then sale: {counts}, {words} words, reach {reach}");
    // the ratio, pair times words over the product of the two counts, exact; its logarithm
    // to base 2 between two ends, and over the reach, Church and Hanks's adjustment for the
    // window
    let (ratio, bits) = (sale.ratio()?, ends(&sale.information()?));
    println!("  ratio {ratio}, {bits} bits");
    println!("  over the reach: {} bits", ends(&sale.adjusted()?));
    // above 3 bits or 2, decided by whole numbers alone, with no logarithm
    let (three, two) = (sale.exceeds(3), sale.exceeds(2));
    println!("  above 3 bits: {three}, above 2 bits: {two}");

    // a ratio that is a power of two has its logarithm at one point
    let home = Association::of(&fold, "home", "made")?;
    let (ratio, bits) = (home.ratio()?, ends(&home.information()?));
    println!("home then made: ratio {ratio}, {bits} bits");
    // other counts with the same ratio are equal in the order; the order is exact
    let jam = Association::of(&fold, "made", "jam")?;
    let (pair, made, jams) = (jam.pair(), jam.first(), jam.second());
    println!("made then jam: pair {pair}, made {made}, jam {jams}");
    let (ratio, to) = (jam.ratio()?, word(order(&jam, &home)));
    println!("  ratio {ratio}, {to} to home then made");
    let is = word(order(&sale, &home));
    println!("jumble then sale is {is} home then made");
    // the ratio is not symmetric: no sale is followed by jumble within the reach, so it has
    // no logarithm, and it is below every association with a pair
    let back = Association::of(&fold, "sale", "jumble")?;
    let (pair, said) = (back.pair(), refusal(back.information()));
    println!("sale then jumble: pair {pair}; {said}");
    println!("  {} jumble then sale", word(order(&back, &sale)));

    // the association as bytes and their digest, and read back from them
    let (length, digest) = (sale.bytes().len(), sale.digest());
    let size = format!("{length} bytes, digest {}", &digest[..16]);
    let read = Association::read(&sale.bytes())?.digest() == digest;
    println!("jumble then sale: {size}; read back the same: {read}");
    // the checker counts the notices again from their marks, each a word or a cut, and
    // finds a pair said to be 3; the other, by a ladder of its own, confirms the true ends,
    // and not those of home then made
    let mut marks: Vec<Option<&str>> = Vec::new();
    for (i, notice) in notices.iter().enumerate() {
        if i > 0 {
            marks.push(None);
        }
        marks.extend(notice.iter().map(|&w| Some(w)));
    }
    let forged = Association::new(3, 3, 3, 32, 4)?;
    let again = check_association(&marks, "jumble", "sale", &sale);
    println!("counted again: {again}");
    let told = check_association(&marks, "jumble", "sale", &forged);
    println!("  with a pair of 3: {told}");
    let ((lo, hi), (hlo, hhi)) = (sale.information()?, home.information()?);
    let held = check_enclosure(&sale, false, &lo, &hi);
    println!("the ends: {held}");
    let other = check_enclosure(&sale, false, &hlo, &hhi);
    println!("  home then made's: {other}");

    // refused: a word the notices never use, a reach of 0, and a pair past what the reach
    // allows
    println!("fete: {}", refusal(Association::of(&fold, "fete", "sale")));
    println!("reach 0: {}", refusal(Association::new(1, 1, 1, 32, 0)));
    println!("a pair of 5: {}", refusal(Association::new(5, 1, 3, 32, 4)));
    Ok(())
}
