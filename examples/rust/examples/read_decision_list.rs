use fastwsp::ground::num::Rational;
use fastwsp::know::read::RuleList;

fn main() -> Result<(), fastwsp::Error> {
    let text = "if x0 <= 1: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";
    let reading = RuleList::parse(text, 3, 3)?;
    println!("{reading}");
    println!("size {}", reading.size());
    let at = |x: [i128; 3]| reading.decide(&x.map(Rational::integer));
    println!(
        "at [1, 7, 0]: {}  at [5, 3, 1]: {}",
        at([1, 7, 0])?,
        at([5, 3, 1])?
    );
    let text = "if x0 < 2: 1\nelif x0 - x2 >= 1 and x1 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";
    let reordered = RuleList::parse(text, 3, 3)?;
    println!(
        "reordered comparisons: {}",
        if reading == reordered {
            "equal"
        } else {
            "different"
        }
    );

    if let Err(e) = RuleList::parse("if x0 * x1 >= 1: 1\nelse: 0", 3, 3) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
