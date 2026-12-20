use fastwsp::ground::lex::{Pieces, Splitter};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // fastwsp holds no language: the rules come in as a value, read whole and named by the digest of its bytes
    let splitter = Splitter::read(&std::fs::read_to_string("examples/data/lex-splitter.txt")?)?;
    println!(
        "the splitter: {} bytes, digest {}...",
        splitter.bytes().len(),
        &splitter.digest()[..16]
    );

    let text = "Dr. Land met Prof. Doig at the LSE. \"Branch and bound?\" she asked. They wrote it in 1960.\n\n\
                The method:\n1. bound each branch;\n2. drop the ones that cannot win.";
    let pieces = splitter.split(text);
    for (i, paragraph) in pieces.paragraphs().iter().enumerate() {
        for sentence in paragraph {
            println!("  paragraph {i}: {sentence}");
        }
    }
    // a list item is a sentence of its own, and its marker never ends one; an abbreviation never does either
    let words = splitter.words("The rules don't hold a language: they cut words, that's all.");
    println!("words: {}", words.join(" | "));
    let back = if Pieces::read(&pieces.text())? == pieces {
        "the same"
    } else {
        "different"
    };
    println!("the pieces read back from their text: {back}");
    Ok(())
}
