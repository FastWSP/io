use fastwsp::ground::lp::{feasible, verify_feasible, Feasible};
use fastwsp::ground::num::Rational;

// what the checker says of an answer: that it holds, or each reason it fails, a line each
fn verdict(reasons: &[String]) -> String {
    if reasons.is_empty() {
        "holds".to_string()
    } else {
        format!("fails\n  {}", reasons.join("\n  "))
    }
}

// a list of exact numbers, written out
fn show(v: &[Rational]) -> String {
    let parts: Vec<String> = v.iter().map(|x| x.to_string()).collect();
    format!("({})", parts.join(", "))
}

fn main() -> Result<(), fastwsp::Error> {
    let n = Rational::integer;
    // a train to fit between a bus that comes in at 9 and a ferry that leaves at 11, in hours:
    // it leaves after the bus, takes an hour at least, and arrives before the ferry
    let rows = |ferry: Rational| {
        vec![
            (vec![n(-1), n(0)], n(-9)),
            (vec![n(1), n(-1)], n(-1)),
            (vec![n(0), n(1)], ferry),
        ]
    };
    // over x = (leave, arrive), a row a, b says a · x <= b, and a row marked strict a · x < b
    let strict = [true, false, true];
    // the answer is a point, with the gap it keeps from every strict row:
    // the largest they can all keep at once, up to 1
    let answer = feasible(&rows(n(11)), &strict)?;
    if let Feasible::Point { x, gap } = &answer {
        let (leave, arrive) = (x[0], x[1]);
        println!("point: leave at {leave}, arrive at {arrive}, with a gap of {gap}");
    }

    // a train that leaves after 9 and takes an hour at least arrives after 10: with the ferry
    // at 10 or half past nine no point meets the rows; y has a multiplier a row, none negative
    for ferry in [n(10), Rational::new(19, 2)?] {
        let early = rows(ferry);
        if let Feasible::None { y } = feasible(&early, &strict)? {
            // the rows times y, added: the left sides cancel and the right sides add to t
            let mut t = Rational::ZERO;
            for (v, (_, b)) in y.iter().zip(&early) {
                t = t.checked_add(&v.checked_mul(b)?)?;
            }
            // t below zero says 0 <= t; t at 0 says 0 < 0, as y uses a strict row
            let says = if t == Rational::ZERO {
                "0 < 0".to_string()
            } else {
                format!("0 <= {t}")
            };
            println!("the ferry at {ferry}: none, y = {}, so {says}", show(&y));
        }
    }

    // the checker reads an answer against the rows and the marks alone, and says why it fails
    let half = Rational::new(1, 2)?;
    // leave as the bus comes in, arrive as the ferry leaves: on the edge of both strict rows
    let forged = Feasible::Point {
        x: vec![n(9), n(11)],
        gap: half,
    };
    let edges = verdict(&verify_feasible(&rows(n(11)), &strict, &forged)?);
    println!("leave at 9, arrive at 11, with a gap of {half}: {edges}");
    // multipliers of a half each refute the ferry at 10, and not the ferry at 11
    let halves = Feasible::None {
        y: vec![half, half, half],
    };
    let reused = verdict(&verify_feasible(&rows(n(11)), &strict, &halves)?);
    println!("y of a half each, with the ferry at 11: {reused}");
    let found = verdict(&verify_feasible(&rows(n(11)), &strict, &answer)?);
    println!("the point found: {found}");

    // an answer has one form in bytes: a line padded with spaces to a multiple of 8 bytes with
    // its line feed, then each number, x and then the gap, as its numerator and denominator
    let data = answer.bytes();
    let size = data.len();
    let head = data.iter().take_while(|&&b| b != b'\n').count() + 1;
    let line = String::from_utf8_lossy(&data[..head - 1]);
    let numbers = (size - head) / 32;
    println!("{size} bytes: \"{line}\" and its line feed, then {numbers} numbers of 32 bytes");
    // the digest is the SHA-256 of those bytes, and only those bytes read back as this answer
    let digest = answer.digest();
    let same = Feasible::read(&data)?.digest() == digest;
    println!(
        "digest {}, read back from its bytes the same: {same}",
        &digest[..16]
    );
    Ok(())
}
