use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::{choose, verify_choice, Choice, Scale, Seed};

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

fn whole(ns: &[i128]) -> Vec<Rational> {
    ns.iter().map(|&n| Rational::integer(n)).collect()
}

fn main() -> Result<(), fastwsp::Error> {
    // the jumble sale's raffle: the baker with 1 ticket, the school with 2 and the tea room
    // with 3, one drawn in proportion to its tickets on the stream choice of seed 7 at 0, in
    // at most 100 uniform draws: a round picks one and accepts it with its tickets over 3
    let names = ["the baker", "the school", "the tea room"];
    let tickets = whole(&[1, 2, 3]);
    // a draw: the option, the uniform draws it made and the rounds it refused
    let told = |c: &Choice| {
        let (name, draws, refused) = (names[c.index()], c.draws(), c.refused());
        format!("{name}, in {draws} draws, {refused} refused")
    };
    let stream = Seed(7).stream("choice");
    let won = choose(&tickets, Scale::Plain, &stream, 0, 100)?;
    println!("the first prize: {}", told(&won));
    let (length, digest) = (won.bytes().len(), won.digest());
    let size = format!("{length} bytes, digest {}", &digest[..16]);
    println!("  words read {}; {size}", won.used());
    // five more prizes, each drawn from where the one before stopped
    let (mut prizes, mut at) = (Vec::new(), won.at() + won.used());
    for _ in 0..5 {
        let c = choose(&tickets, Scale::Plain, &stream, at, 100)?;
        prizes.push(format!("{} ({})", names[c.index()], c.draws()));
        at = c.at() + c.used();
    }
    println!("  then: {}", prizes.join(", "));
    // twice the tickets each, the same draw; a stall with none is never drawn
    let doubled = choose(&whole(&[2, 4, 6]), Scale::Plain, &stream, 0, 100)?;
    let none = choose(&whole(&[0, 2, 3]), Scale::Plain, &stream, 0, 100)?;
    let (twice, without) = (names[doubled.index()], names[none.index()]);
    println!("twice the tickets: {twice}; the baker with none: {without}");

    // the next word after "the jumble", drawn in proportion to exp of its score, sale 2, hall
    // 1 and cakes 0, with no float; one added to every score changes nothing
    let words = ["sale", "hall", "cakes"];
    let (scores, shifted) = (whole(&[2, 1, 0]), whole(&[3, 2, 1]));
    let word = Seed(7).stream("word");
    let (mut drawn, mut same) = (Vec::new(), true);
    for at in 0..4 {
        let c = choose(&scores, Scale::Exp, &word, at, 100)?;
        same &= c == choose(&shifted, Scale::Exp, &word, at, 100)?;
        drawn.push(words[c.index()]);
    }
    let drawn = drawn.join(" ");
    println!("the next word: {drawn}; shifted, the same: {same}");

    // the checker replays the rounds word by word, and finds a first prize said to be the
    // tea room's
    let check = |c: &Choice| -> Result<String, fastwsp::Error> {
        Ok(verdict(&verify_choice(&tickets, &stream, c)?))
    };
    println!("  the first prize checked: {}", check(&won)?);
    let forged = Choice::new(Scale::Plain, 3, 2, 0, 2, 2, 0)?;
    println!("  said to be the tea room: {}", check(&forged)?);

    // refused: a raffle with no tickets, one where nobody bought any, and a budget of one draw
    let nobody = whole(&[0, 0, 0]);
    let empty = refusal(choose(&[], Scale::Plain, &stream, 0, 100));
    println!("no tickets: {empty}");
    let bought = refusal(choose(&nobody, Scale::Plain, &stream, 0, 100));
    println!("none bought: {bought}");
    let one = refusal(choose(&tickets, Scale::Plain, &stream, 0, 1));
    println!("one draw: {one}");
    Ok(())
}
