use fastwsp::ground::num::Rational;
use fastwsp::ground::pick::Rule;
use fastwsp::measure::rank::{
    best_match, match_slack, match_terms, verify_match, Collection, Match,
};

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
    // a village library's shelf of six books, each by the words of its blurb, as numbers
    let words = [
        "garden", "roses", "pruning", "bees", "honey", "jam", "bread", "oven",
    ];
    let books: Vec<Vec<usize>> = vec![
        vec![0, 1, 2],
        vec![3, 4, 0],
        vec![1, 0, 5],
        vec![6, 7],
        vec![0, 3],
        vec![5, 4, 7],
    ];
    let mut shelf = Collection::new();
    for book in &books {
        shelf.add(book)?;
    }
    // BM25 of Robertson & Zaragoza at k1 = 6/5 and b = 3/4, logarithms at 16 binary places; a
    // best match must score above 0, and the margin is 0
    let (k1, b, places) = (Rational::new(6, 5)?, Rational::new(3, 4)?, 16);
    let rule = Rule::new(Some(Rational::ZERO), None, Rational::ZERO)?;
    let ask = |query: &[usize]| {
        query
            .iter()
            .map(|&t| words[t])
            .collect::<Vec<_>>()
            .join(" ")
    };
    let told = |m: &Match| {
        let d = m.decision();
        let tied: Vec<String> = d.tied().iter().map(|i| i.to_string()).collect();
        let tied = if tied.is_empty() {
            String::new()
        } else {
            format!(" {}", tied.join(" and "))
        };
        let best = d.best().map_or("none".to_string(), |x| x.to_string());
        format!(
            "{}{tied}, slack {}, best {best}",
            d.verdict().as_str(),
            m.slack()
        )
    };

    // a reader asks for roses and pruning: one book is ahead by more than the slack
    let roses = best_match(&shelf, &[1, 2], &books, k1, b, places, &rule)?;
    println!("{}: {}", ask(&[1, 2]), told(&roses));
    let carried: Vec<String> = roses.carried()[0]
        .iter()
        .map(|(t, sum)| format!("{} {sum}", words[*t]))
        .collect();
    println!(
        "  book {} carried {}",
        roses.decision().tied()[0],
        carried.join(", ")
    );
    // garden is in four books of six: BM25 weighs it below 0 and takes score from the books
    // that hold it; the match floors each term's part at 0, so it adds nothing
    let both = [1, 0];
    let mut weighed = Vec::new();
    let mut floored = Vec::new();
    for book in &books {
        weighed.push(shelf.bm25(&both, book, k1, b, places)?.to_string());
        let sums = match_terms(&shelf, &both, book, k1, b, places)?;
        floored.push(sums.iter().map(|(_, sum)| sum).sum::<i128>().to_string());
    }
    println!("{}, BM25: {}", ask(&both), weighed.join(", "));
    let with_garden = best_match(&shelf, &both, &books, k1, b, places, &rule)?;
    println!(
        "  the match: {}; {}",
        floored.join(", "),
        told(&with_garden)
    );
    // jam is in two books alike in length: they tie, and the match never picks between them
    let jam = best_match(&shelf, &[5], &books, k1, b, places, &rule)?;
    println!("{}: {}", ask(&[5]), told(&jam));
    // garden alone can add nothing: no book scores above 0, and there is no match; nor does it
    // widen the slack, 3 for every word of the query that can add
    let garden = best_match(&shelf, &[0], &books, k1, b, places, &rule)?;
    println!("{}: {}", ask(&[0]), told(&garden));
    println!(
        "the slack of {}: {}",
        ask(&[1, 2, 0]),
        match_slack(&shelf, &[1, 2, 0])?
    );

    // the match is its own certificate: its text, its bytes and its SHA-256
    let text = roses.text();
    let lines: Vec<&str> = text.trim_end().split('\n').collect();
    let last = lines[lines.len() - 1];
    println!("its text: {}; ... {last}", lines[..2].join("; "));
    let named = format!(
        "{} bytes, digest {}",
        roses.bytes().len(),
        &roses.digest()[..16]
    );
    println!("{named}");
    // the checker reads the shelf's counts and computes it again, calling nothing of the match
    let check = |m: &Match| -> Result<String, fastwsp::Error> {
        Ok(verdict(&verify_match(
            &shelf,
            &[1, 2],
            &books,
            k1,
            b,
            places,
            &rule,
            m,
        )?))
    };
    println!("the match: {}", check(&roses)?);
    // the same decision with one sum a unit higher than the book carried
    let (first, second) = (roses.carried()[0][0], roses.carried()[0][1]);
    let raised = vec![vec![first, (second.0, second.1 + 1)]];
    let forged = Match::new(roses.slack(), roses.decision().clone(), raised)?;
    println!("a sum a unit high: {}", check(&forged)?);

    // refused, as BM25 refuses: a k1 below 0, and more than 48 binary places
    let below = Rational::new(-1, 1)?;
    let k1_below = best_match(&shelf, &[1], &books, below, b, places, &rule);
    println!("k1 below 0: {}", refusal(k1_below));
    println!(
        "49 places: {}",
        refusal(best_match(&shelf, &[1], &books, k1, b, 49, &rule))
    );
    Ok(())
}
