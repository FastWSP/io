use fastwsp::ground::lex::{block_scores, tile, Cutoff};
use fastwsp::ground::num::Rational;

fn main() -> Result<(), fastwsp::Error> {
    let vocabulary = [
        "goal", "match", "team", "score", "bread", "oven", "sugar", "flour",
    ];
    let sport = "goal match team goal score match team goal the match score team goal match \
                 the team score goal match team";
    let food = "bread oven sugar flour bread the oven sugar bread flour oven sugar the \
                bread flour sugar oven bread sugar flour";
    let mut words: Vec<&str> = sport.split(' ').chain(food.split(' ')).collect();
    words.extend(sport.split(' ').take(12));
    let tokens: Vec<Option<usize>> = words
        .iter()
        .map(|w| vocabulary.iter().position(|v| v == w))
        .collect();
    let scores: Vec<Rational> = block_scores(&tokens, 4, 2, 16)?
        .into_iter()
        .map(Rational::integer)
        .collect();

    // TextTiling's depth stage on any exact gap scores: smoothed, each gap's depth,
    // then the boundaries, deepest first
    let cutoffs = [
        ("liberal", Cutoff::Liberal),
        ("conservative", Cutoff::Conservative),
        ("40000", Cutoff::Above(Rational::integer(40000))),
    ];
    for (name, cutoff) in cutoffs {
        let t = tile(&scores, 2, 1, cutoff, 2)?;
        println!("cutoff {name}: boundaries at gaps {:?}", t.boundaries);
    }
    let t = tile(&scores, 2, 1, Cutoff::Conservative, 2)?;
    let line = |v: &[Rational]| {
        v.iter()
            .map(|x| x.to_string())
            .collect::<Vec<_>>()
            .join(" ")
    };
    println!("smoothed: {}", line(&t.smoothed));
    println!("depths: {}", line(&t.depths));
    let after: Vec<String> = t
        .boundaries
        .iter()
        .map(|g| (4 * (g + 1)).to_string())
        .collect();
    println!("so the topics change after tokens {}", after.join(", "));
    Ok(())
}
