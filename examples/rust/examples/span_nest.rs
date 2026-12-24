use fastwsp::ground::span::{check_nesting, nest, Nesting, Span};

fn main() -> Result<(), fastwsp::Error> {
    // a short letter, in ASCII: a character is one byte, one scalar value and one UTF-16 unit
    let lines = [
        "Dear Ann,",
        "The well is full again. Old Tom said 'the rain came at last' and laughed.",
        "We stay a week.",
    ];
    let text = lines.join("\n");
    // an interval around a piece of the letter, with a label whose meaning is the caller's
    let kinds = ["letter", "paragraph", "sentence", "quotation", "underline"];
    let around = |label: u32, piece: &str| {
        let start = text.find(piece).expect("a piece of the letter");
        Span::new(start, start + piece.len(), label)
    };
    // given out of order: the last paragraph twice, as a paragraph and as its one sentence, and
    // an underline that ends where the quotation starts
    let given = [
        around(1, lines[2])?,
        around(2, "The well is full again.")?,
        around(3, "'the rain came at last'")?,
        around(0, &text)?,
        around(4, "Old Tom said ")?,
        around(2, "Old Tom said 'the rain came at last' and laughed.")?,
        around(1, lines[1])?,
        around(2, "We stay a week.")?,
    ];

    // no two cross, so nest gives the forest: each interval's parent, the innermost that contains
    // it, and its depth, how many do. Of two equal intervals the one given later is the inner;
    // two that only touch do not cross, and neither contains the other
    let nesting = nest(&given)?;
    let forest = nesting.forest().expect("they nest");
    println!(
        "a letter of {} characters, and {} intervals that nest:",
        text.len(),
        given.len()
    );
    for (i, span) in given.iter().enumerate() {
        let (start, end, kind) = (span.start(), span.end(), kinds[span.label() as usize]);
        let placed = match forest.parent(i) {
            Some(parent) => format!("parent {parent}"),
            None => "a root".to_string(),
        };
        let depth = forest.depth(i).expect("an interval of the forest");
        println!("  {i} {kind} [{start}, {end}): {placed}, depth {depth}");
    }
    // at a position, every interval that contains it, outermost first, down to the innermost
    for word in ["Dear", "said", "rain", "week"] {
        let at = text.find(word).expect("a word of the letter");
        let names: Vec<String> = forest
            .chain(at)
            .iter()
            .map(|&i| format!("{i} {}", kinds[given[i].label() as usize]))
            .collect();
        let chain = names.join(" > ");
        let innermost = forest.innermost(at).expect("an interval contains it");
        println!("{word} at {at}: {chain}; the innermost {innermost}");
    }

    // one more underline, from inside the quotation to past its end: the two cross, the first
    // starting before the second, the second starting inside the first and ending past it
    let mut marked = given.to_vec();
    marked.push(around(4, "at last' and laughed.")?);
    let crossed = nest(&marked)?;
    let (first, second) = crossed.crossing().expect("two cross");
    let (a, b) = (marked[first], marked[second]);
    let order = format!("{} < {} < {} < {}", a.start(), b.start(), a.end(), b.end());
    println!("with one more underline, {first} and {second} cross: {order}");

    // check_nesting reads the intervals and an answer, and calls nothing of nest: both hold
    let forest_holds = check_nesting(&given, &nesting);
    let crossing_holds = check_nesting(&marked, &crossed);
    println!("checked: the forest {forest_holds}, the crossing {crossing_holds}");
    // as bytes, a head line and a count take 22, then each interval 28, its parent's index the
    // last 8, little-endian. Nesting::read tests structure: the quotation put under its
    // grandparent is read, and check_nesting answers false, since there it overlaps sentence 5
    let parent = forest.parent(2).expect("the quotation has a parent");
    let grandparent = forest.parent(parent).expect("and it has a parent");
    let mut data = nesting.bytes();
    data[22 + 28 * 2 + 20] = grandparent as u8;
    let forged = Nesting::read(&data)?;
    let forged_holds = check_nesting(&given, &forged);
    println!("the quotation given {grandparent} for a parent: {forged_holds}");
    Ok(())
}
