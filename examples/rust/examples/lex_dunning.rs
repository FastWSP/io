use fastwsp::ground::lex::{log_likelihood, pair_likelihood, LogLikelihood, Splitter};
use fastwsp::ground::num::Rational;
use std::cmp::Ordering;

// does the second word follow the first more often than it follows any other word?
fn way(found: &LogLikelihood) -> &'static str {
    match found.ordering() {
        Ordering::Greater => "more often than after other words",
        Ordering::Less => "less often than after other words",
        Ordering::Equal => "as often as after other words",
    }
}

fn over(found: &LogLikelihood, threshold: &Rational) -> &'static str {
    match found.reaches(threshold) {
        None => "too near to say",
        Some(true) => "yes",
        Some(false) => "no",
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // fastwsp holds no language: the rules that cut a text into words come in as a value
    let splitter = Splitter::read(
        "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n\
         abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,",
    )?;
    let text = "High water came at noon. The keeper lit the lamp at dusk, and the lamp \
                burned all night. At low water the rocks stood clear, and the keeper walked \
                out to count the seals. High water covered the rocks again by dark. At low \
                water next day the seals were gone. The keeper wrote it down: low water at \
                six, high water at noon, the lamp lit at dusk.";
    let words = splitter.words(text);
    let count = |word: &str| words.iter().filter(|w| w.as_str() == word).count() as u64;
    let follows = |first: &str, second: &str| {
        words
            .windows(2)
            .filter(|p| p[0] == first && p[1] == second)
            .count() as u64
    };
    println!(
        "{} words; low {} times, water {}, the {}, keeper {}",
        words.len(),
        count("low"),
        count("water"),
        count("the"),
        count("keeper")
    );
    // 7.88 is the 99.5% point of chi-squared
    let chi = Rational::new(788, 100)?;
    let pairs = [
        ("low", "water"),
        ("the", "keeper"),
        ("at", "noon"),
        ("the", "the"),
    ];
    for (first, second) in pairs {
        let pair = follows(first, second);
        let found = pair_likelihood(pair, count(first), count(second), words.len() as u64)?;
        let (k1, n1, k2, n2) = found.counts();
        println!(
            "  {first} {second}: {k1} of {n1} against {k2} of {n2}, {}, \
             ratio about {:.2}, over 7.88: {}",
            way(&found),
            found.ratio().lo(),
            over(&found, &chi)
        );
    }

    // Dunning (1993), rows of his Table 2 by their four counts, of 31,777 pairs each: the
    // pair, the first word without the second, the second without the first, and neither.
    // Read by rows or by columns, the ratio is the one he prints
    let table = [
        ("270.72", 110, 2442, 111, 29114),
        ("263.90", 29, 13, 123, 31612),
        ("167.23", 10, 0, 3, 31764),
        ("61.61", 3, 0, 0, 31774),
    ];
    for (printed, ab, a_only, b_only, neither) in table {
        let rows = log_likelihood(ab, ab + a_only, b_only, b_only + neither)?.ratio();
        let columns = log_likelihood(ab, ab + b_only, a_only, a_only + neither)?.ratio();
        let close = rows.hi() - rows.lo() < 1e-9 && columns.hi() - columns.lo() < 1e-9;
        println!(
            "  printed {printed}: by rows {:.2}, by columns {:.2}, each enclosed within {}",
            rows.lo(),
            columns.lo(),
            if close { "a billionth" } else { "more" }
        );
    }

    // Kiss & Strunk (2006), Table 1: four words after a sentence's end, of 35,775 ends among
    // 847,207 tokens, the count of their Table 7. All four pass their threshold of 30; only
    // which way each leans tells a word that starts sentences from one that seldom does
    let thirty = Rational::integer(30);
    let starters = [
        ("ist", 9758, 182),
        ("zu", 7643, 71),
        ("dennoch", 231, 80),
        ("erstens", 38, 21),
    ];
    for (word, second, pair) in starters {
        let found = pair_likelihood(pair, 35775, second, 847207)?;
        println!(
            "  {word}: ratio about {:.4}, over 30: {}, {}",
            found.ratio().lo(),
            over(&found, &thirty),
            way(&found)
        );
    }
    Ok(())
}
