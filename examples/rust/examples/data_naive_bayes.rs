use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::make::data::NaiveBayesFold;

fn main() -> Result<(), fastwsp::Error> {
    let vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"];
    let classes = ["sport", "food"];
    let sport: [&[usize]; 4] = [&[0, 1, 2], &[0, 0, 2], &[1, 2, 2], &[0, 1]];
    let food: [&[usize]; 4] = [&[3, 4], &[3, 5, 5], &[4, 5, 3], &[5, 4]];

    // counted as a fold: documents a class and each term's occurrences a class, nothing else kept
    let mut fold = NaiveBayesFold::new(vocabulary.len(), classes.len())?;
    for d in sport {
        fold.add(d, 0)?;
    }
    for d in food {
        fold.add(d, 1)?;
    }
    println!(
        "documents {:?}, tokens {:?}, 'goal' in sport {} times",
        fold.documents(),
        fold.tokens(),
        fold.count(0, 0)
    );

    // log theta_c + sum N_t log theta_t|c, in base 2 at 16 places, the same bits on every platform
    let query = [0, 2, 4]; // goal, team, oven
    let s = fold.scores(&query, 16)?;
    println!("scores for 'goal team oven': {s:?}");
    let (lead, n) = (s[0] - s[1], query.len());
    println!(
        "sport leads by {lead} units; a lead past 2(1 + {n}) = {} decides the real posterior",
        2 * (1 + n)
    );

    // the same scores compiled into a one-layer network: decide chooses as the scores do
    let net = fold.network(16)?;
    let counts: Vec<Rational> = (0..vocabulary.len())
        .map(|t| Rational::integer(query.iter().filter(|&&q| q == t).count() as i128))
        .collect();
    let widths: Vec<String> = net.widths().iter().map(|w| w.to_string()).collect();
    println!(
        "compiled: {} linear, it chooses {}",
        widths.join("-"),
        classes[decide(&net, &counts)?]
    );

    // counted in two places and merged, the same fold; a word outside the vocabulary is counted aside
    let (mut here, mut there) = (NaiveBayesFold::new(6, 2)?, NaiveBayesFold::new(6, 2)?);
    for d in sport {
        here.add(d, 0)?;
    }
    for d in food {
        there.add(d, 1)?;
    }
    here.merge(&there)?;
    println!(
        "merged: {}",
        if here == fold {
            "the same fold"
        } else {
            "different"
        }
    );
    fold.add(&[0, 9], 0)?;
    println!(
        "a document with a term past the vocabulary: {} token counted aside",
        fold.outside()
    );
    Ok(())
}
