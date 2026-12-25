use fastwsp::ground::span::{Span, Unit};
use fastwsp::ground::token::{check_name, name, name_words, NameRules, Tokens};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // how a name is cut: the characters that part its words, and the rules, in rank order, of
    // the classes a word begins between: l lower-case, U upper-case, a any letter, 9 a digit
    let rules = NameRules::read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a")?;
    let cuts: Vec<&str> = (0..rules.cuts()).filter_map(|k| rules.cut(k)).collect();
    let separators: Vec<String> = rules.separators().iter().map(char::to_string).collect();
    let (parted, ranked) = (separators.join(" "), cuts.join(" "));
    println!("separators {parted}; cuts in rank order {ranked}");

    // one name written five ways, each cut and its words lower-cased: one list of words
    let ways = [
        "loadCsvFile",
        "LoadCSVFile",
        "load_csv_file",
        "LOAD-CSV-FILE",
        "load.csv.file",
    ];
    println!("one name written five ways:");
    for written in ways {
        let words = name_words(written, &name(&rules, written)?)?;
        println!("  {written}: {}", words.join(" "));
    }

    // each word of a name with what began it, the start of a run or the first rule that holds;
    // the name is ASCII, so its bytes and its characters count alike
    let header = "parseHTTP2Header";
    let found = name(&rules, header)?;
    let began = |p: &Span| match p.label() {
        1 => "at the start".to_string(),
        label => format!("by {}", rules.cut(label as usize - 2).unwrap_or_default()),
    };
    let words: Vec<String> = found
        .tokens()
        .iter()
        .map(|p| format!("{} {}", &header[p.start()..p.end()], began(p)))
        .collect();
    println!("{header}: {}", words.join(", "));
    // another table, without the rules for digits, cuts it otherwise
    let plain = NameRules::read("names\nseparators _\ncuts l|U U|Ul")?;
    let otherwise = name_words(header, &name(&plain, header)?)?;
    println!("  without the digit rules: {}", otherwise.join(" "));

    // a table's text may have extra spaces and a final line feed, and is written in one form,
    // so a table has one digest
    let loose = NameRules::read("names\nseparators   _ -  .\ncuts  l|U U|Ul a|9  9|a\n")?;
    let same = loose.text() == rules.text();
    let digest = loose.digest();
    let short = &digest[..16];
    println!("the table written loosely: the same text {same}, digest {short}");

    // the checker reads each rule by a matcher of its own: the cut after parse moved a byte on
    let first = found.pieces()[0].end();
    let on = |x: usize| if x == first { x + 1 } else { x };
    let moved: Vec<Span> = found
        .pieces()
        .iter()
        .map(|p| Span::new(on(p.start()), on(p.end()), p.label()))
        .collect::<Result<_, _>>()?;
    let forged = Tokens::new(Unit::Byte, found.len(), &moved)?;
    let held = check_name(&rules, header, &found);
    let refused = check_name(&rules, header, &forged);
    println!("checked: {held}; the first cut a byte on: {refused}");
    // the pieces of one name do not fit another
    println!("the pieces of parseHTTP2Header given for parseHTTP:");
    println!("  {}", refusal(name_words("parseHTTP", &found)));
    Ok(())
}
