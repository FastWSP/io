use fastwsp::ground::lex::Splitter;
use fastwsp::ground::span::{Span, Unit, UnitIndex};
use fastwsp::ground::token::{check_words, sentences, words, Tokens};

fn main() -> Result<(), fastwsp::Error> {
    // a splitter's rules: where a sentence ends, mr. an abbreviation, an apostrophe inside a
    // word, and a full stop or a comma inside a number
    let splitter = Splitter::read(
        "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations mr\ninitials no\n\
         list-markers\napostrophes '\njoiners . ,",
    )?;
    // a page of a garden diary in two paragraphs, a line ending inside a sentence
    let page = "Frost came early, after 3 mild nights. Mr. Hale's dahlias\n\
                were lost by morning.\n\n\
                Next spring 🌱: café chairs out, and no talk of frost.";

    // the words and the sentences of the page as pieces that tile it, counted in bytes of
    // UTF-8; a word is labelled 1, a number 2, a gap 0, and a sentence carries its paragraph
    let found = words(&splitter, page)?;
    let said = sentences(&splitter, page)?;
    let labelled = |tokens: &Tokens, label: u32| {
        let pieces = tokens.pieces();
        pieces.iter().filter(|p| p.label() == label).count()
    };
    let [word, number, gap] = [1, 2, 0].map(|label| labelled(&found, label));
    let count = found.count();
    println!("{count} pieces: {word} words, {number} number, {gap} gaps");
    let paragraphs: Vec<String> = said
        .tokens()
        .iter()
        .map(|p| p.label().to_string())
        .collect();
    let sentenced = said.tokens().len();
    let joined = paragraphs.join(" ");
    println!("{sentenced} sentences, in paragraphs {joined}");

    // a piece's text, cut from the page's bytes
    let text = |p: &Span| &page[p.start()..p.end()];
    // each frost, where it stands, and the sentence that holds the byte it starts at
    let is_frost = |p: &Span| text(p).to_lowercase() == "frost";
    let pieces = found.pieces();
    let frosts: Vec<usize> = (0..pieces.len())
        .filter(|&i| is_frost(&pieces[i]))
        .collect();
    for &i in &frosts {
        let p = pieces[i];
        let at = said.at(p.start()).unwrap_or_default();
        let nth = said.pieces()[..=at]
            .iter()
            .filter(|s| s.label() != 0)
            .count();
        let paragraph = said.pieces()[at].label();
        let place = format!("sentence {nth}, paragraph {paragraph}");
        println!("frost at bytes {} to {}: {place}", p.start(), p.end());
    }
    // a sentence's text, its line end read as one space: the sentence of byte 60
    let holding = said.pieces()[said.at(60).unwrap_or_default()];
    let sixty = text(&holding).replace('\n', " ");
    println!("the sentence of byte 60: {sixty}");

    // the same pieces in scalar values and in UTF-16 units, by an index of the page: the
    // seedling takes 4 bytes, 1 scalar value and 2 UTF-16 units, and the é of café 2 bytes
    let index = UnitIndex::new(page, 16)?;
    let scalar = found.convert(page, &index, Unit::Scalar)?;
    let utf16 = found.convert(page, &index, Unit::Utf16)?;
    let last = frosts[frosts.len() - 1];
    let ends = |tokens: &Tokens| {
        let p = tokens.pieces()[last];
        format!("{} to {}", p.start(), p.end())
    };
    let (in_bytes, in_scalars) = (ends(&found), ends(&scalar));
    println!("the last frost: bytes {in_bytes}, scalar values {in_scalars}");
    println!("  UTF-16 units {}", ends(&utf16));
    // each frost marked, the page cut at offsets in the language's own unit: bytes in Rust,
    // scalar values in Python and UTF-16 units in JavaScript
    let own: Vec<&str> = pieces.iter().map(text).collect();
    let mut marked = String::new();
    for (i, piece) in own.iter().enumerate() {
        if frosts.contains(&i) {
            marked.push_str(&format!("[{piece}]"));
        } else {
            marked.push_str(piece);
        }
    }
    println!("marked:\n{marked}");

    // the words' bytes: a line, the unit, the length and the count, then 12 bytes a piece
    let bytes = found.bytes();
    println!("{} bytes, digest {}", bytes.len(), &found.digest()[..16]);
    println!("  read back the same: {}", Tokens::read(&bytes)? == found);
    // the checker calls the splitter, never words, and holds each token to its word
    let label = |p: &Span| if p.label() == 2 { 1 } else { p.label() };
    let relabel = |p: &Span| Span::new(p.start(), p.end(), label(p));
    let relabelled: Vec<Span> = pieces.iter().map(relabel).collect::<Result<_, _>>()?;
    let forged = Tokens::new(Unit::Byte, found.len(), &relabelled)?;
    let held = check_words(&splitter, page, &found);
    let refused = check_words(&splitter, page, &forged);
    println!("checked: {held}; the number 3 labelled a word: {refused}");
    Ok(())
}
