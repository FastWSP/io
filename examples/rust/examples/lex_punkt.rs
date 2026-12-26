use fastwsp::ground::lex::{punkt_types, PunktFold, Splitter};

fn main() -> Result<(), fastwsp::Error> {
    // fastwsp holds no language, and these rules list no abbreviation: the text's own counts
    // have to find them
    let splitter = Splitter::read(
        "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n\
         abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,",
    )?;
    let text = "The boat left at 6 a.m. with Capt. Reed at the helm. By 9 a.m. the swell \
                stood at approx. two metres. Dr. Hale read the glass at noon. It fell a \
                point an hour. At 2 p.m. Dr. Hale asked Capt. Reed to turn for home. The \
                boat was back by 5 p.m. and the wind fell. Dr. Hale wrote it all down at 7 \
                p.m. that night.";
    let types = punkt_types(&splitter, text)?;
    println!(
        "{} tokens, {} of them ending in one full stop, of {} types",
        types.tokens(),
        types.periods(),
        types.types().len()
    );
    // short and always before a full stop: an abbreviation;
    // long, seen seldom, or seen without one: an ordinary word
    let shown = ["capt", "dr", "fell", "noon", "p.m"];
    for t in types.types().iter().filter(|t| shown.contains(&t.word())) {
        println!(
            "  {}: {} with a full stop, {} without, score about {:.4}, {}",
            t.word(),
            t.with_period(),
            t.without_period(),
            t.score().lo(),
            t.verdict().name()
        );
    }
    // the list learnt goes into the rules, and a full stop after one of its types
    // ends no sentence
    let learnt = splitter.with_abbreviations(&types.abbreviations())?;
    println!(
        "learnt: {}; the text is {} sentences before, {} after",
        types.abbreviations().join(", "),
        splitter.split(text).sentences().len(),
        learnt.split(text).sentences().len()
    );

    // Kiss & Strunk (2006), rows of their Table 2 by its counts, in their sample of
    // 351,529 tokens; 20,994 of them ending in a full stop fit the ratios the table prints
    let mut fold = PunktFold::new(&splitter);
    let rows = [
        ("n.h", 5, 0),
        ("u.s.a", 5, 0),
        ("alex", 8, 2),
        ("ore", 5, 1),
        ("mo", 8, 3),
    ];
    for (word, k, c) in rows {
        fold.add_counts(word, k, c)?;
    }
    fold.add_counts(&"x".repeat(40), 20994 - 31, 0)?;
    fold.add_tokens(351529 - 20994 - 6)?;
    for t in fold.result()?.types().iter().filter(|t| t.length() < 40) {
        println!(
            "  {}: log λ about {:.2}, score in [{}, {}], {}",
            t.word(),
            t.log_lambda().lo(),
            t.score().lo(),
            t.score().hi(),
            t.verdict().name()
        );
    }
    Ok(())
}
