use fastwsp::ground::span::{check_cover, cover, Span};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a label is a number whose meaning is the caller's: this program names its three here
    let kinds = ["name", "place", "quotation"];
    let (name, place, quotation) = (0, 1, 2);
    // one line, in ASCII so that a position counts bytes, characters and UTF-16 units alike
    let line = "Tom wrote 'meet me at Paddington' and took the train to Bath.";
    // the marks two readers made on it, each a stretch [start, end) and a label: both
    // marked the name, and one took the quote marks into the quotation and the other did not
    let first = [
        Span::new(0, 3, name)?,
        Span::new(10, 33, quotation)?,
        Span::new(56, 60, place)?,
    ];
    let second = [
        Span::new(22, 32, place)?,
        Span::new(0, 3, name)?,
        Span::new(11, 32, quotation)?,
    ];
    let marks = [first, second].concat();

    // the cover cuts the line where its set of labels changes, and nowhere else: each run, in
    // order, has the labels of the marks that contain its positions, and a gap has none
    let both = cover(line.len(), &marks)?;
    println!(
        "{} marks over {} positions: {} runs",
        marks.len(),
        both.len(),
        both.count()
    );
    let mut pieces = Vec::new();
    for run in both.runs() {
        let piece = &line[run.start()..run.end()];
        let names: Vec<&str> = run
            .labels()
            .iter()
            .map(|&label| kinds[label as usize])
            .collect();
        let carried = if names.is_empty() {
            "gap".to_string()
        } else {
            names.join(", ")
        };
        println!("  [{}, {}) {carried}: \"{piece}\"", run.start(), run.end());
        pieces.push(piece);
    }
    // every position lies in exactly one run, so the pieces joined are the line
    let whole = pieces.concat() == line;
    println!("the pieces joined are the line: {whole}");

    // its bytes: the head line "span-cover 1", then the length, the number of runs and
    // each run's start, end and number of labels, 8 bytes each, and its labels, 4 bytes each
    let size = both.bytes().len();
    let digest = both.digest();
    println!("{size} bytes, digest {}", &digest[..16]);
    // the digest is the SHA-256 of the bytes, and the order the marks come in changes neither
    let turned = cover(line.len(), &[second, first].concat())?;
    let same = turned.digest() == digest;
    println!("with the second reader's marks first, the same digest: {same}");

    // checked apart: the checker makes each label's union by a sort and a merge of its own,
    // and calls nothing of the method that made the cover
    let checked = check_cover(line.len(), &marks, &both);
    println!("checked against the {} marks: {checked}", marks.len());
    // the first reader's cover does not carry the place the second marked in the quotation
    let alone = cover(line.len(), &first)?;
    let other = check_cover(line.len(), &marks, &alone);
    println!(
        "the first reader's cover, {} runs, against all the marks: {other}",
        alone.count()
    );

    // a stretch is given start first: the quotation given end first is refused
    let backwards = refusal(Span::new(32, 11, quotation));
    println!("given end first: {backwards}");
    Ok(())
}
