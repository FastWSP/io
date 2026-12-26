use fastwsp::ground::lex::{fnv1a64, hashed_counts, Vocabulary};

fn main() -> Result<(), fastwsp::Error> {
    let tokens = ["bound", "branch", "bound", "drop", "win"];
    let show = |v: Vec<(u64, i64)>, sign: bool| -> String {
        let parts: Vec<String> = v
            .iter()
            .map(|(s, n)| {
                if sign {
                    format!("{s}:{n:+}")
                } else {
                    format!("{s}:{n}")
                }
            })
            .collect();
        parts.join(", ")
    };
    // the hashing trick: one 64-bit FNV-1a hash of each token gives its slot and its sign;
    // only the slots it touches are kept
    println!("fnv1a64('bound') = {}", fnv1a64(b"bound"));
    println!(
        "signed, 8 slots: {}",
        show(hashed_counts(&tokens, 8, true)?, true)
    );
    println!(
        "unsigned, 8 slots: {}",
        show(hashed_counts(&tokens, 8, false)?, false)
    );
    println!(
        "2^16 slots: {}",
        show(hashed_counts(&tokens, 1 << 16, true)?, true)
    );

    // or counts over a vocabulary handed in, its own text and digest,
    // with the tokens it does not hold counted
    let vocabulary = Vocabulary::new(vec!["branch".into(), "bound".into(), "drop".into()])?;
    let (counts, outside) = vocabulary.counts(&tokens);
    let digest = vocabulary.digest();
    println!(
        "over branch, bound, drop: {counts:?}, {outside} outside; digest {}...",
        &digest[..16]
    );
    Ok(())
}
