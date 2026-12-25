use fastwsp::ground::num::Rational;
use fastwsp::make::data::{bayes_prefix, verify_bayes_prefix, BayesPrefix, NaiveBayesFold};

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

fn main() -> Result<(), fastwsp::Error> {
    // a village newsletter's letters, read out a word at a time: is this one about the
    // garden or the kitchen? A word is its number in this list; the fold counts the first
    // six, and "dear", the seventh, is a word it never counted
    let words = ["seed", "soil", "rose", "flour", "oven", "jam", "dear"];
    let classes = ["garden", "kitchen"];
    let garden = vec![vec![0, 1, 2], vec![0, 0, 1], vec![2, 1, 2], vec![0, 2]];
    let kitchen = vec![vec![3, 4], vec![3, 5, 5], vec![4, 5, 3], vec![5, 4]];
    let mut fold = NaiveBayesFold::new(6, classes.len())?;
    for d in &garden {
        fold.add(d, 0)?;
    }
    for d in &kitchen {
        fold.add(d, 1)?;
    }
    // where a prefix ends, in the letter's own words, and which class it proves ahead
    let told = |p: &BayesPrefix, letter: &[usize]| match p.words() {
        None => format!("no prefix of the {} words", p.total()),
        Some(n) => {
            let said: Vec<&str> = letter[..n].iter().map(|&w| words[w]).collect();
            let ahead = classes[p.leader()];
            format!(
                "after {n} of {}, \"{}\": {ahead} ahead",
                p.total(),
                said.join(" ")
            )
        }
    };

    // a letter, and the fewest of its words after which garden is proved ahead by odds of
    // 8: each score is held as [score, score + width), and a lead counts only past the width
    let letter: Vec<usize> = vec![0, 2, 5, 1, 2, 0];
    let said: Vec<&str> = letter.iter().map(|&w| words[w]).collect();
    println!("the letter: {}", said.join(" "));
    let eight = bayes_prefix(&fold, &letter, &Rational::integer(8), 16)?;
    println!("odds 8 at 16 places: {}", told(&eight, &letter));
    let scores = format!("{} and {}", eight.leader_score(), eight.runner_up_score());
    let lead = format!("lead {}, bar {}", eight.proved_lead(), eight.bar());
    println!("  scores {scores}, width {}; {lead}", eight.width());
    // the real odds after each word, to a tenth, from the fold's own counts: the ratio of the
    // classes' documents, times each word's (1 + its count) / (6 + the class's words) in one
    // over the other
    let weight = |c: usize, w: usize| {
        (1 + fold.count(c, w)) as f64 / (fold.terms() as u64 + fold.tokens()[c]) as f64
    };
    let mut exact = fold.documents()[0] as f64 / fold.documents()[1] as f64;
    let mut odds = Vec::new();
    for &w in &letter {
        exact *= weight(0, w) / weight(1, w);
        odds.push(format!("{exact:.1}"));
    }
    println!("  the real odds word by word: {}", odds.join(", "));
    // here higher odds take more of the letter, though no law says they must, and past what
    // the whole letter holds there is none
    for o in [32, 128, 512] {
        let p = bayes_prefix(&fold, &letter, &Rational::integer(o), 16)?;
        println!("odds {o}: {}", told(&p, &letter));
    }
    // "fewest" is the fewest the enclosure proves: at fewer binary places each score is held
    // more loosely, and at 0 a unit is a whole bit, the width two units a word
    for places in [16, 4, 0] {
        let p = bayes_prefix(&fold, &letter, &Rational::integer(64), places)?;
        println!("odds 64 at {places} places: {}", told(&p, &letter));
    }
    // a word the fold never counted moves no score: it moves only where the prefix ends
    let mut dear = vec![6];
    dear.extend(&letter);
    let with_dear = bayes_prefix(&fold, &dear, &Rational::integer(8), 16)?;
    let pairs = [&with_dear, &eight].map(|p| (p.leader_score(), p.runner_up_score()));
    let same = pairs[0] == pairs[1];
    println!(
        "with \"dear\" first: {}; the same scores: {same}",
        told(&with_dear, &dear)
    );

    // the answer is its own certificate: its text, its bytes and its SHA-256
    let text = eight.text();
    let lines: Vec<&str> = text.trim_end().split('\n').collect();
    let last = lines[lines.len() - 1];
    println!("its text: {}; ... {last}", lines[..3].join("; "));
    println!(
        "{} bytes, digest {}",
        eight.bytes().len(),
        &eight.digest()[..16]
    );
    // the checker forms each score again from the fold's counts, calling nothing of the method
    println!(
        "the answer: {}",
        verdict(&verify_bayes_prefix(&fold, &letter, &eight)?)
    );
    let early = BayesPrefix::new(
        *eight.odds(),
        eight.frac_bits(),
        eight.bar(),
        eight.total(),
        eight.words().map(|n| n - 1),
        eight.known() - 1,
        eight.leader(),
        eight.runner_up(),
        eight.leader_score(),
        eight.runner_up_score(),
    )?;
    println!(
        "a word sooner: {}",
        verdict(&verify_bayes_prefix(&fold, &letter, &early)?)
    );

    // refused: odds below 1, more than 48 binary places, and a fold of one class
    let half = Rational::new(1, 2)?;
    println!(
        "odds 1/2: {}",
        refusal(bayes_prefix(&fold, &letter, &half, 16))
    );
    let eight_odds = Rational::integer(8);
    println!(
        "49 places: {}",
        refusal(bayes_prefix(&fold, &letter, &eight_odds, 49))
    );
    let mut alone = NaiveBayesFold::new(6, 1)?;
    alone.add(&garden[0], 0)?;
    println!(
        "one class: {}",
        refusal(bayes_prefix(&alone, &letter, &eight_odds, 16))
    );
    Ok(())
}
