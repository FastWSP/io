use fastwsp::ground::num::Rational;
use fastwsp::ground::pick::{decide, verify_decision, Decision, Rule};

// what the checker says of a decision: that it holds, or each reason it fails, a line each
fn verdict(reasons: &[String]) -> String {
    if reasons.is_empty() {
        "holds".to_string()
    } else {
        format!("fails\n  {}", reasons.join("\n  "))
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // four cakes at a village show, each marked out of 10 by three judges; a cake's score is
    // its mean mark, an exact fraction
    let cakes = ["lemon", "ginger", "plum", "walnut"];
    let marks = [(8, 9, 9), (9, 9, 7), (7, 8, 8), (9, 8, 9)];
    let scores: Vec<Rational> = marks
        .iter()
        .map(|&(a, b, c)| Rational::new(a + b + c, 3))
        .collect::<Result<_, _>>()?;
    let scored: Vec<String> = cakes
        .iter()
        .zip(&scores)
        .map(|(cake, score)| format!("{cake} {score}"))
        .collect();
    println!("the scores: {}", scored.join(", "));

    // a decision names every cake within the margin of the best, or none, and never picks
    // among them: one is a choice, two or more a tie the show settles by its own rule
    let named = |options: &[usize]| {
        let names: Vec<&str> = options.iter().map(|&i| cakes[i]).collect();
        names.join(", ")
    };
    let shown = |x: Option<&Rational>| x.map(Rational::to_string).unwrap_or_default();
    let told = |d: &Decision| {
        let (said, names) = (d.verdict().as_str(), named(d.tied()));
        let (best, gap) = (shown(d.best()), shown(d.gap()));
        format!("{said} {names}; best {best}, the rest {gap} behind")
    };
    let level = decide(&scores, &Rule::new(None, None, Rational::ZERO)?)?;
    println!("at a margin of 0: {}", told(&level));
    let near = decide(&scores, &Rule::new(None, None, Rational::new(1, 3)?)?)?;
    println!("at a margin of 1/3: {}", told(&near));
    // with walnut withdrawn, lemon leads ginger by more than the margin: it is chosen
    let three = decide(&scores[..3], &Rule::new(None, None, Rational::ZERO)?)?;
    let (choice, said) = (three.choice().unwrap_or_default(), three.verdict().as_str());
    let lead = format!("{} {said}, ahead by {}", cakes[choice], shown(three.gap()));
    println!("walnut withdrawn: {lead}");
    // a floor the best must reach: a prize only at a score of 9 or more, so none is given
    let nine = Rule::new(None, Some(Rational::integer(9)), Rational::ZERO)?;
    let floor = decide(&scores, &nine)?;
    let (said, best) = (floor.verdict().as_str(), shown(floor.best()));
    println!("a prize at 9 or more: {said}, best {best}, none tied");

    // the decision carries its rule, and its text is its bytes; the SHA-256 names it
    let text = level.text();
    let parts: Vec<&str> = text.lines().collect();
    println!("its text: {}", parts.join("; "));
    let (one, other) = (level.digest(), near.digest());
    println!("digest {}; at 1/3, {}", &one[..16], &other[..16]);
    // a mark more for every cake from every judge moves the best by 1 and nothing else
    let raised: Vec<Rational> = marks
        .iter()
        .map(|&(a, b, c)| Rational::new(a + b + c + 3, 3))
        .collect::<Result<_, _>>()?;
    let raised = decide(&raised, &Rule::new(None, None, Rational::ZERO)?)?;
    println!("a mark more each: {}", told(&raised));

    // the checker reads the scores and a decision, and calls nothing of decide
    let made = verify_decision(&scores, &level)?;
    println!("the decision made: {}", verdict(&made));
    // lemon alone, walnut left out of the tie
    let zero = || Rule::new(None, None, Rational::ZERO);
    let (best, third) = (Rational::new(26, 3)?, Rational::new(1, 3)?);
    let alone = Decision::new(zero()?, 4, Some(best), vec![0], Some(third))?;
    let reasons = verify_decision(&scores, &alone)?;
    println!("lemon alone: {}", verdict(&reasons));
    // the tie as it is, the rest said to be 1 behind
    let best = Rational::new(26, 3)?;
    let wide = Decision::new(zero()?, 4, Some(best), vec![0, 3], Some(Rational::ONE))?;
    let reasons = verify_decision(&scores, &wide)?;
    println!("a gap of 1: {}", verdict(&reasons));
    Ok(())
}
