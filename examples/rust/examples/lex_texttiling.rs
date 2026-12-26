use fastwsp::ground::lex::block_scores;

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
    // a token is a term's index, or none for a stop word,
    // which counts towards its sequence's size only
    let tokens: Vec<Option<usize>> = words
        .iter()
        .map(|w| vocabulary.iter().position(|v| v == w))
        .collect();

    // Hearst (1997): sequences of w = 4 tokens; at each gap, the cosine of the counts
    // of the k = 2 sequences either side
    let scores = block_scores(&tokens, 4, 2, 16)?;
    println!(
        "{} tokens, {} gaps between sequences of 4",
        tokens.len(),
        scores.len()
    );
    let text: Vec<String> = scores.iter().map(|s| s.to_string()).collect();
    println!("scores at 16 places: {}", text.join(" "));
    for (gap, s) in scores.iter().enumerate() {
        if *s == 0 {
            let after = 4 * (gap + 1);
            println!("gap {gap}, after token {after}: the blocks either side share no term");
        }
    }
    Ok(())
}
