use fastwsp::ground::fact::{Fact, Store, Value};
use fastwsp::ground::num::Rational;
use fastwsp::ground::scan::Names;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// a walker's notes on the trees of a village green: a tree, what is said of it, a value,
// who said it and how sure they were, or that it is denied; the words are names of one
// table, numbered in byte order, and a note holds only their numbers
const WORDS: [&str; 9] = [
    "oak", "ash", "elm", "nest", "planted", "owl", "crow", "Ann", "Ben",
];

struct Notes {
    names: Names,
}

impl Notes {
    fn no(&self, word: &str) -> u32 {
        self.names
            .number(word.as_bytes())
            .expect("a word of the table")
    }

    fn word(&self, n: u32) -> String {
        String::from_utf8_lossy(&self.names.name(n).expect("a name's number")).into_owned()
    }

    fn note(
        &self,
        tree: &str,
        said: &str,
        value: Value,
        by: &str,
        sure: (i128, i128),
        denied: bool,
    ) -> Fact {
        let sureness = Rational::new(sure.0, sure.1).expect("a fraction");
        Fact::new(
            self.no(tree),
            self.no(said),
            value,
            denied,
            self.no(by),
            sureness,
        )
        .expect("a sureness from 0 to 1")
    }

    fn told(&self, f: &Fact) -> String {
        let value = match f.value() {
            Value::Whole(w) => w.to_string(),
            Value::Name(n) => self.word(n),
            _ => unreachable!(),
        };
        let say = if f.denied() { "no " } else { "" };
        let (subject, relation) = (self.word(f.subject()), self.word(f.relation()));
        let source = self.word(f.source());
        format!(
            "{subject} {say}{relation} {value}, {source} {}",
            f.sureness()
        )
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let w = Notes {
        names: Names::new(&WORDS, 64)?,
    };
    let name = |word: &str| Value::Name(w.no(word));
    // Ann's notes in the order she walked; a tree was planted in one year, so planted is a
    // relation allowed one value a tree, and the store holds at most 5 notes
    let notes = [
        w.note("oak", "planted", Value::Whole(1890), "Ann", (3, 4), false),
        w.note("ash", "nest", name("owl"), "Ann", (1, 1), false),
        w.note("elm", "nest", name("crow"), "Ann", (2, 3), false),
        w.note("oak", "nest", name("crow"), "Ann", (1, 2), true),
        w.note("ash", "planted", Value::Whole(1902), "Ann", (1, 2), false),
    ];
    let mut ann = Store::new(&w.names, &[w.no("planted")], 5)?;
    let mut added = Vec::new();
    for f in notes {
        added.push(ann.insert(f)?.to_string());
    }
    let again = ann.insert(notes[2])?;
    println!(
        "{} notes, each new: {}; again: {again}",
        ann.len(),
        added.join(" ")
    );
    // held in one order, whatever the order they came in: by tree, what is said, the value, a
    // name before a year, denial and who said it, each by its number, and last the sureness:
    // its numerator, then its denominator, in lowest terms
    println!("in the store's order:");
    for i in 0..ann.len() {
        println!(
            "  {i} {}",
            w.told(&ann.get(i).expect("a place of the store"))
        );
    }
    let oak = ann.range(w.no("oak"), None);
    let planted = ann.range(w.no("oak"), Some(w.no("planted")));
    println!(
        "the oak: places {} to {}; its planting: place {}",
        oak.0,
        oak.1 - 1,
        planted.0
    );
    // a note is all of its parts: the same with another sureness is another note
    let surer = w.note("elm", "nest", name("crow"), "Ann", (1, 1), false);
    let (held, sure_of) = (ann.contains(&notes[2]), ann.contains(&surer));
    println!("held: {held}; sure of it: {sure_of}");

    // the bytes: a line filled to a multiple of 8, the table's digest and count, the single
    // relation, then 88 bytes a note; the same notes in another order, the same bytes
    let data = ann.bytes();
    let head = String::from_utf8_lossy(&data[..9]).into_owned();
    println!(
        "{} bytes, \"{head}\", digest {}",
        data.len(),
        &ann.digest()[..16]
    );
    let mut back = Store::new(&w.names, &[w.no("planted")], 5)?;
    for f in notes.iter().rev() {
        back.insert(*f)?;
    }
    println!("walked the other way: {}", back.digest() == ann.digest());
    let read = Store::read(&data, &w.names, 5)?;
    println!("read back: {}", read == ann);

    // refused: a tree no name of the table numbers, a sureness above 1, a sixth new note in a
    // store of 5, and the bytes read over another table
    let (last, three_quarters) = (w.names.len() as u32, Rational::new(3, 4)?);
    let pine = Fact::new(
        last,
        w.no("planted"),
        Value::Whole(1890),
        false,
        w.no("Ann"),
        three_quarters,
    )?;
    println!("a tree with no name: {}", refusal(ann.insert(pine)));
    let beyond = Rational::new(3, 2)?;
    let sure = Fact::new(
        w.no("ash"),
        w.no("nest"),
        name("owl"),
        false,
        w.no("Ben"),
        beyond,
    );
    println!("sure beyond certain: {}", refusal(sure));
    let sixth = w.note("elm", "planted", Value::Whole(1875), "Ann", (1, 4), false);
    println!(
        "a sixth note: {}; still {}",
        refusal(ann.insert(sixth)),
        ann.len()
    );
    let other = Names::new(&["oak", "ash"], 16)?;
    println!("another table: {}", refusal(Store::read(&data, &other, 5)));
    Ok(())
}
