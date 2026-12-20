use fastwsp::ground::lex::{SuffixRules, TermMap};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Porter's rules of 1980, written in his own notation and read as a value; the crate runs whatever rules it is given
    let rules = SuffixRules::read(&std::fs::read_to_string(
        "examples/data/lex-porter-1980.txt",
    )?)?;
    println!(
        "the rules: {} bytes, digest {}...",
        rules.bytes().len(),
        &rules.digest()[..16]
    );
    let words = [
        "caresses",
        "ponies",
        "relational",
        "conditional",
        "hopping",
        "generalization",
        "agreed",
        "sky",
    ];
    for word in words {
        println!(
            "  {word} -> {}, measure {}",
            rules.stem(word),
            rules.measure(word)
        );
    }

    // any other normaliser's output comes in as a term map; what it does not hold is counted
    let irregular = TermMap::read("term-map\nmice\tmouse\nran\trun\n")?;
    let (terms, outside) = irregular.map(&["mice", "ran", "fast"]);
    println!(
        "mice ran fast -> {} ({outside} not in the map)",
        terms.join(" ")
    );
    if let Err(e) = SuffixRules::read("suffix-rules\nletters a b\nstep 1a\nX -> Y\n") {
        println!("rules that do not read: {} {e}", e.name());
    }
    Ok(())
}
