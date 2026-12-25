use fastwsp::ground::num::Rational;
use fastwsp::measure::sample::{check_quantile, quantile, Quantile};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // the nine who finished a village run, their times in seconds, fastest first
    let times = [1290, 1302, 1315, 1340, 1366, 1381, 1420, 1455, 1510].map(Rational::integer);
    let (quarter, half) = (Rational::new(1, 4)?, Rational::new(1, 2)?);

    // the time a quarter of the field had beaten, by each of the nine rules, with the places
    // of the two times it is formed from and the weight of the later one; none is a default
    println!("the quarter mark of {} times:", times.len());
    for rule in 1..=9 {
        let q = quantile(&times, &quarter, rule)?;
        let (low, high) = (q.lower_index, q.upper_index);
        let from = format!("places {low} and {high}, weight {}", q.weight);
        println!("  rule {rule}: {} s, from {from}", q.value);
    }

    // the middle time: seven rules give the fifth runner's, and rules 3 and 4 do not
    let mut middle = Vec::new();
    for rule in 1..=9 {
        middle.push(quantile(&times, &half, rule)?.value.to_string());
    }
    println!("the middle time by rules 1 to 9: {}", middle.join(", "));

    // the board lists the runners by their numbers, not their times; the check counts that
    // list as it stands, and never sorts it: a time is the one at place i where fewer than i
    // are below it and at least i are at or below it
    let board = [1381, 1290, 1455, 1315, 1510, 1340, 1302, 1420, 1366].map(Rational::integer);
    let q = quantile(&times, &quarter, 7)?;
    let held = check_quantile(&board, &q)?;
    println!("rule 7 at a quarter, checked against the board: {held}");
    // the same claim a second slower is not refused: the check answers false
    let slower = Quantile::new(
        q.rule,
        q.p,
        q.count,
        q.lower_index,
        q.upper_index,
        q.weight,
        q.lower,
        q.upper,
        Rational::integer(1316),
    );
    let later = check_quantile(&board, &slower)?;
    println!("the same claim at 1316 s: {later}");

    // the bytes: a line filled to 24, the count and the two places, then five fractions
    let bytes = q.bytes();
    let head = String::from_utf8_lossy(&bytes[..24]).trim_end().to_string();
    let (size, digest) = (bytes.len(), q.digest());
    println!("{size} bytes, \"{head}\", digest {}", &digest[..16]);
    println!("read back: {}", Quantile::read(&bytes)? == q);

    // refused: a rule with no number, the board in place of the times in order, and a share
    // above the whole field
    println!("rule 0: {}", refusal(quantile(&times, &half, 0)));
    let unsorted = refusal(quantile(&board, &half, 7));
    println!("the board as it stands: {unsorted}");
    let over = Rational::new(5, 4)?;
    println!("five quarters: {}", refusal(quantile(&times, &over, 7)));
    Ok(())
}
