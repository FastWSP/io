use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::{round_onto, verify_rounded, Rounded, Seed};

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

// a rounding: its two neighbours on the grid, the chance of going up, and the result
fn told(r: &Rounded) -> String {
    let (low, high, chance, result) = (r.low(), r.high(), r.chance(), r.result());
    format!("{low} or {high}, up with chance {chance}: {result}")
}

fn main() -> Result<(), fastwsp::Error> {
    // a day's flour, 7/3 sacks, ordered in half sacks: rounded onto the halves, up with the
    // chance of its remainder, by one uniform draw on the stream round of seed 7 at 0
    let stream = Seed(7).stream("round");
    let (flour, half) = (Rational::new(7, 3)?, Rational::new(1, 2)?);
    let day = round_onto(&flour, &half, &stream, 0)?;
    println!("7/3 sacks: {}", told(&day));
    let (length, digest) = (day.bytes().len(), day.digest());
    let size = format!("{length} bytes, digest {}", &digest[..16]);
    println!("  words read {}; {size}", day.used());
    // a week, each day read from where the one before stopped, since a rounding never moves
    // the stream; each day's chance is the same 2/3
    let (mut week, mut at) = (Vec::new(), 0);
    for _ in 0..7 {
        let r = round_onto(&flour, &half, &stream, at)?;
        week.push(r.result().to_string());
        at = r.at() + r.used();
    }
    println!("a week: {}", week.join(" "));

    // the paper's two numbers: 1 + 0.1 onto the whole numbers, up with chance 1/10, and a
    // value a quarter of the way, up with chance 1/4; on the grid nothing is drawn
    let one = Rational::integer(1);
    for x in [Rational::new(11, 10)?, Rational::new(5, 4)?] {
        println!("{x}: {}", told(&round_onto(&x, &one, &stream, 0)?));
    }
    let on = round_onto(&Rational::new(5, 2)?, &half, &stream, 0)?;
    println!("5/2 onto halves: {}, words read {}", told(&on), on.used());
    // moved by three half sacks, or twice the flour in whole sacks: one draw, the same way
    let moved = told(&round_onto(&Rational::new(23, 6)?, &half, &stream, 0)?);
    let twice = told(&round_onto(&Rational::new(14, 3)?, &one, &stream, 0)?);
    println!("23/6 onto halves: {moved}; 14/3 onto wholes: {twice}");

    // the checker replays the draw from the words alone, and finds a day said to go down
    let checked = verdict(&verify_rounded(&stream, &day)?);
    println!("  the day checked: {checked}");
    let (two, five_halves, chance) = (Rational::integer(2), day.high(), day.chance());
    let down = Rounded::new(flour, half, two, *five_halves, *chance, 0, 1, false)?;
    let found = verdict(&verify_rounded(&stream, &down)?);
    println!("  said to go down: {found}");

    // refused: a grid of nothing, a part in 2^64, whose chance has too large a denominator,
    // and a rounding said to read a word where nothing was drawn
    let part = Rational::new(1, 1 << 64)?;
    let zero = refusal(round_onto(&flour, &Rational::ZERO, &stream, 0));
    println!("a grid of 0: {zero}");
    let tiny = refusal(round_onto(&part, &one, &stream, 0));
    println!("a part in 2^64: {tiny}");
    let x = Rational::new(5, 2)?;
    let forged = Rounded::new(x, half, x, x, Rational::ZERO, 0, 1, false);
    println!("a word read on the grid: {}", refusal(forged));
    Ok(())
}
