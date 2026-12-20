use fastwsp::know::read::{grade, RuleList};
use fastwsp::make::data::from_rule;

fn main() -> Result<(), fastwsp::Error> {
    let t = from_rule("D5", None)?;
    for text in [
        "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0",
        "if x0 < 2: 1\nelif x1 >= 1: 2\nelse: 0",
        "else: 0",
    ] {
        let (agreement, size) = grade(&RuleList::parse(text, 3, 3)?, &t.reference, &t.domain)?;
        println!(
            "agreement {agreement}, size {size}: {}",
            text.replace('\n', "; ")
        );
    }
    Ok(())
}
