use fastwsp::ground::num::Rational;
use fastwsp::measure::rank::Collection;

fn main() -> Result<(), fastwsp::Error> {
    let vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"];
    let documents: Vec<Vec<usize>> = vec![
        vec![0, 1, 2],
        vec![0, 0, 2],
        vec![1, 2, 2],
        vec![0, 1],
        vec![3, 4],
        vec![3, 5, 5],
        vec![4, 5, 3],
        vec![5, 4],
    ];

    // the collection is a fold of its counts: documents, their summed length, and the documents holding each term
    let mut collection = Collection::new();
    for d in &documents {
        collection.add(d)?;
    }
    let (n, length, terms) = (
        collection.documents(),
        collection.length(),
        collection.terms(),
    );
    println!(
        "{n} documents, {length} tokens, {terms} terms; 'goal' in {}",
        collection.containing(0)
    );

    // Robertson & Zaragoza (2009), equation 3.15: k1 = 6/5, b = 3/4, the logarithm in base 2 at 16 places;
    // a score lies within 3 units a query term below the real one, the same on every platform
    let query = [0, 4]; // goal, oven
    for (i, score) in collection.rank(
        &query,
        &documents,
        Rational::new(6, 5)?,
        Rational::new(3, 4)?,
        16,
        3,
    )? {
        let words: Vec<&str> = documents[i].iter().map(|&t| vocabulary[t]).collect();
        println!(
            "  document {i} ({}): {score}, about {:.4}",
            words.join(" "),
            score as f64 / 65536.0
        );
    }

    // counted in two places and merged: the same collection
    let (mut here, mut there) = (Collection::new(), Collection::new());
    for d in &documents[..3] {
        here.add(d)?;
    }
    for d in &documents[3..] {
        there.add(d)?;
    }
    here.merge(&there)?;
    println!(
        "merged: {}",
        if here == collection {
            "the same collection"
        } else {
            "different"
        }
    );
    Ok(())
}
