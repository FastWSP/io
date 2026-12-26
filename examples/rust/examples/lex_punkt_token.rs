use fastwsp::ground::lex::{
    punkt_marks, punkt_types, PunktContextFold, PunktMark, PunktReason, Splitter,
};
use fastwsp::ground::num::Rational;

fn yes(fact: bool) -> &'static str {
    if fact {
        "yes"
    } else {
        "no"
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // fastwsp holds no language, and these rules list no abbreviation: the text's own counts
    // have to find them
    let splitter = Splitter::read(
        "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n\
         abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,",
    )?;
    let text = "The boat left at 6 a.m. with Capt. J. Reed at the helm. By 9 a.m. the swell \
                stood at two metres. Dr. Hale read the glass at noon. It fell a point an \
                hour. At 2 p.m. Dr. Hale asked Capt. J. Reed to turn for home. The boat was \
                back by 5 p.m. The wind fell at dusk. Dr. Hale wrote it all down at 7 p.m. \
                that night.";
    // every full stop that ends a token gets a mark: the type stage's tag first, then what the
    // token after it makes of it
    let marks = punkt_marks(&splitter, text)?;
    let tagged = |tag: &str| marks.iter().filter(|m| m.tag().as_str() == tag).count();
    let before = |m: &PunktMark| text[..m.end()].split(' ').next_back().unwrap_or("");
    let after = |m: &PunktMark| text[m.end()..].trim().split(' ').next().unwrap_or("");
    let shown = |m: &PunktMark| {
        format!(
            "{} before {}: {}, then {} ({})",
            before(m),
            after(m),
            m.first().as_str(),
            m.tag().as_str(),
            m.reason().as_str()
        )
    };
    let ended = marks.iter().filter(|m| m.ends_sentence()).count();
    println!(
        "{} full stops: {} tagged A, {} S, {} AS; a sentence ends at {} of them",
        marks.len(),
        tagged("A"),
        tagged("S"),
        tagged("AS"),
        ended
    );
    // p.m. is an abbreviation, and The after it is a word the text writes lower-case too, and
    // never upper-case inside a sentence: a sentence ends there as well
    for m in marks
        .iter()
        .filter(|m| m.reason() != PunktReason::TypeStage)
    {
        println!("  {}", shown(m));
    }
    let types = punkt_types(&splitter, text)?;
    let learnt = splitter.with_abbreviations(&types.abbreviations())?;
    println!(
        "sentences: {} by the rules alone, {} with the list the type stage learnt \
         ({}), {} by the marks",
        splitter.split(text).sentences().len(),
        learnt.split(text).sentences().len(),
        types.abbreviations().join(", "),
        ended
    );

    // Capt. stands twice, too seldom for the type stage to learn it, so the learnt list and
    // the marks both end a sentence after it. The fold takes any list: the one learnt, and
    // with it a type the caller knows
    let mut abbreviations = types.abbreviations();
    abbreviations.push("capt".to_string());
    let mut fold = PunktContextFold::new(&splitter, &abbreviations)?;
    fold.add(text)?;
    let context = fold.result()?;
    let all = context.marks(text);
    let ends: Vec<&str> = all
        .iter()
        .filter(|m| m.ends_sentence())
        .map(before)
        .collect();
    println!(
        "with capt handed in: {} sentences, ending {}",
        ends.len(),
        ends.join(" ")
    );
    // the four facts the orthographic heuristic reads of a type
    for word in ["the", "reed"] {
        if let Some([upper, lower, upper_inside, lower_after_end]) = context.written(word) {
            println!(
                "  {}: written upper-case {}, lower-case {}, \
                 upper-case inside a sentence {}, lower-case after a sure end {}",
                word,
                yes(upper),
                yes(lower),
                yes(upper_inside),
                yes(lower_after_end)
            );
        }
    }
    // a single letter or a number and the type after it, tied by Dunning's ratio where it
    // reaches the paper's 7.88
    let (collocation, starter) = context.thresholds();
    println!(
        "thresholds {} and {}: {} collocations, {} frequent sentence starters, \
         {} ties left undecided",
        collocation,
        starter,
        context.collocations().len(),
        context.starters().len(),
        context.undecided()
    );
    for (first, second, found) in context.collocations() {
        let (k1, n1, k2, n2) = found.counts();
        println!(
            "  {} {}: {} of {} against {} of {}, ratio about {:.2}",
            first,
            second,
            k1,
            n1,
            k2,
            n2,
            found.ratio().lo()
        );
    }

    // with the first threshold at 20 no pair is a collocation, and J. still ends nothing: Reed
    // is upper-case and never written lower-case, a name
    let mut strict = PunktContextFold::with(
        &splitter,
        &abbreviations,
        Rational::new(20, 1)?,
        Rational::new(30, 1)?,
        true,
    )?;
    strict.add(text)?;
    let held = strict.result()?;
    let again = held.marks(text);
    if let Some(m) = again.iter().find(|m| before(m) == "J.") {
        println!(
            "at 20: {} collocations; {}",
            held.collocations().len(),
            shown(m)
        );
    }
    Ok(())
}
