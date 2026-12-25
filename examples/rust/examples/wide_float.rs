use fastwsp::ground::num::Rational;
use fastwsp::ground::wide::{check_enclosure, check_f64, check_f64_exact, check_nearest_exact};
use fastwsp::ground::wide::{f64_of, nearest_f64_of, Edge, Rounding, WideRational};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// a float's 64 bits, as one whole number and in hex
fn hex(x: f64) -> String {
    format!("{:016x}", x.to_bits())
}

fn whole(n: u32) -> Result<WideRational, fastwsp::Error> {
    WideRational::parse(&n.to_string(), 64)
}

// the product of a fraction and the whole numbers from one to another
fn times(value: &WideRational, from: u32, to: u32) -> Result<WideRational, fastwsp::Error> {
    let mut product = value.checked_mul(&whole(1)?)?;
    for k in from..=to {
        product = product.checked_mul(&whole(k)?)?;
    }
    Ok(product)
}

// the four directions, by name
const DIRECTIONS: [(&str, Rounding); 4] = [
    ("nearest_even", Rounding::NearestEven),
    ("floor", Rounding::Floor),
    ("ceiling", Rounding::Ceiling),
    ("towards_zero", Rounding::TowardsZero),
];

fn main() -> Result<(), fastwsp::Error> {
    // a lamp lights with a chance of 0.98, and a string of 40 in series lights only when every
    // lamp does: the chance is an exact fraction, and each direction gives a float near it
    let lamp = WideRational::parse("0.98", 64)?;
    let mut lit = whole(1)?;
    for _ in 0..40 {
        lit = lit.checked_mul(&lamp)?;
    }
    println!("a lamp lights with a chance of {lamp}; all 40 lit, as a float:");
    for (name, d) in DIRECTIONS {
        println!("  {name}: {}", lit.to_f64(d, Edge::Refuse)?);
    }
    // the two floats either side of it, the floor's and the ceiling's, one step apart in bits
    let (lo, hi) = lit.enclose_f64(Edge::Refuse)?;
    println!("  between {} and {}", hex(lo), hex(hi));
    // the checkers read a claim by its bits and decide it apart from the method: the two ends
    // pass, swapped they do not, and the floor's float is not the nearest
    let held = check_enclosure(&lit, lo, hi, Edge::Refuse)?;
    let swapped = check_enclosure(&lit, hi, lo, Edge::Refuse)?;
    let nearest = check_f64(&lit, lo, Rounding::NearestEven, Edge::Refuse)?;
    println!("  checked: {held}; swapped: {swapped}; the floor's as the nearest: {nearest}");

    // the float 0.98 is not the chance 0.98: read from its bits, it is the fraction it is, a
    // little below the lamp's
    let written = WideRational::from_f64(0.98, 64)?;
    let less = written < lamp;
    println!("the float 0.98 is {written}, below 49/50: {less}");
    let (down, up) = lamp.enclose_f64(Edge::Refuse)?;
    println!("  49/50 lies between {down} and {up}");
    // a claim given by its value: the float's is the floor of 49/50 and the nearest to it, and
    // 49/50 itself is no float's value
    let as_floor = check_f64_exact(&lamp, &written, Rounding::Floor, Edge::Refuse)?;
    let as_nearest = check_nearest_exact(&lamp, &written)?;
    let itself = check_nearest_exact(&lamp, &lamp)?;
    println!("  as the floor: {as_floor}; as the nearest: {as_nearest}; 49/50: {itself}");

    // a Rational holds the chance for up to 22 lamps, and its own float is within three units
    // of the last place: where it is not the nearest, how many units from it
    let step = Rational::new(49, 50)?;
    let mut r = Rational::new(1, 1)?;
    let mut off = Vec::new();
    for n in 1..=22 {
        r = r.checked_mul(&step)?;
        let units = r.to_f64().to_bits() as i64 - nearest_f64_of(&r).to_bits() as i64;
        if units != 0 {
            off.push(format!("{n} lamps {units:+}"));
        }
    }
    let off = off.join(", ");
    println!("a Rational's own float, in units from the nearest: {off}");
    let (own, near) = (r.to_f64(), f64_of(&r, Rounding::NearestEven));
    let floor = f64_of(&r, Rounding::Floor);
    println!("  for 22: its own {own}, the nearest {near}, the floor {floor}");

    // the orders of 171 lamps along the string, 171!, pass the largest float, and the nearest
    // is refused; the edge says what to give instead
    let orders = times(&whole(1)?, 2, 171)?;
    let refused = refusal(orders.to_f64(Rounding::NearestEven, Edge::Refuse));
    println!("the orders of 171 lamps, to nearest: {refused}");
    // extended, the floats run on to infinity: down it is the largest float, up it is +∞
    let below = hex(orders.to_f64(Rounding::Floor, Edge::Extended)?);
    let above = hex(orders.to_f64(Rounding::Ceiling, Edge::Extended)?);
    println!("  extended: the floor {below}, the ceiling {above}");
    // largest gives the largest float in every direction, the ceiling's below the value
    let saturated = DIRECTIONS
        .iter()
        .all(|&(_, d)| orders.to_f64(d, Edge::Largest) == Ok(f64::MAX));
    println!("  largest, the largest float in all four directions: {saturated}");
    // an enclosure holds the value, so extended it ends at +∞, and largest is refused
    let (first, last) = orders.enclose_f64(Edge::Extended)?;
    println!("  enclosed, extended: {} to {}", hex(first), hex(last));
    let largest = refusal(orders.enclose_f64(Edge::Largest));
    println!("  enclosed, largest: {largest}");

    // the chance that a shuffle of 200 lamps comes out in one order, 1/200!, is below the
    // least float: to nearest it is 0, and its enclosure holds it above 0
    let shuffles = times(&orders, 172, 200)?;
    let once = whole(1)?.checked_div(&shuffles)?;
    let nearest = hex(once.to_f64(Rounding::NearestEven, Edge::Refuse)?);
    println!("one order of 200 lamps in a shuffle, to nearest: {nearest}");
    let (none, least) = once.enclose_f64(Edge::Refuse)?;
    println!("  enclosed: {} to {}", hex(none), hex(least));
    // the least float read exactly is one over 2^1074, a denominator of 17 limbs, and 16 are
    // refused; the words are the refusal's own and speak of evaluations
    let exact = WideRational::from_f64(least, 17)?;
    let (top, bottom) = (exact.numerator(), exact.denominator());
    let size = format!("{} bits in {} limbs", bottom.bits(), bottom.limbs());
    println!("  the least float is {top}/2^1074, {size}");
    let narrow = refusal(WideRational::from_f64(least, 16));
    println!("  under 16 limbs: {narrow}");
    // a claim of 0 as the ceiling does not pass, and the least float does
    let zero = check_f64(&once, 0.0, Rounding::Ceiling, Edge::Refuse)?;
    let smallest = check_f64(&once, least, Rounding::Ceiling, Edge::Refuse)?;
    println!("  0 claimed as the ceiling: {zero}; the least float: {smallest}");
    Ok(())
}
