use fastwsp::ground::fact::{
    findings_bytes, findings_digest, merge, verify, verify_merge, Fact, Found, Store, Value,
};
use fastwsp::ground::num::Rational;
use fastwsp::ground::scan::Names;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// what a checker says: that it holds, or its first reason
fn verdict(reasons: &[String]) -> String {
    match reasons.first() {
        Some(reason) => format!("fails: {reason}"),
        None => "holds".to_string(),
    }
}

// two walkers' notes on the trees of a village green, over one table of names: a tree,
// what is said of it, a value, who said it and how sure they were, or that it is denied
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

    fn store(&self, notes: &[Fact], limit: u32) -> Result<Store, fastwsp::Error> {
        let mut s = Store::new(&self.names, &[self.no("planted")], limit)?;
        for f in notes {
            s.insert(*f)?;
        }
        Ok(s)
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let w = Notes {
        names: Names::new(&WORDS, 64)?,
    };
    let name = |word: &str| Value::Name(w.no(word));
    // Ann's notebook and Ben's: each tree was planted in one year, so planted is a relation
    // allowed one value a tree
    let ann_notes = [
        w.note("oak", "planted", Value::Whole(1890), "Ann", (3, 4), false),
        w.note("ash", "nest", name("owl"), "Ann", (1, 1), false),
        w.note("elm", "nest", name("crow"), "Ann", (2, 3), false),
        w.note("oak", "nest", name("crow"), "Ann", (1, 2), true),
    ];
    let ben_notes = [
        w.note("oak", "planted", Value::Whole(1902), "Ben", (1, 2), false),
        w.note("ash", "nest", name("owl"), "Ben", (2, 3), true),
        w.note("elm", "nest", name("crow"), "Ben", (1, 1), false),
        w.note("oak", "nest", name("crow"), "Ben", (1, 3), true),
    ];
    let (ann, ben) = (w.store(&ann_notes, 4)?, w.store(&ben_notes, 8)?);
    // joined, every note of both is kept as it was, and the larger limit is the join's; the
    // join is the same either way round, and a notebook joined with itself is itself
    let (both, turned, twice) = (merge(&ann, &ben)?, merge(&ben, &ann)?, merge(&ann, &ann)?);
    let (sizes, limit) = ((ann.len(), ben.len(), both.len()), both.limit());
    println!(
        "{} and {} notes joined: {}, at most {limit}",
        sizes.0, sizes.1, sizes.2
    );
    let same = format!(
        "either way round {}, with itself {}",
        turned == both,
        twice == ann
    );
    println!("{same}, digest {}", &both.digest()[..16]);
    // nothing is overwritten: both years of the oak stand
    let (start, end) = both.range(w.no("oak"), Some(w.no("planted")));
    for i in start..end {
        println!("  {}", w.told(&both.get(i).expect("a place of the store")));
    }

    // what the join finds, each with its two witnesses: the same said by two walkers, a note
    // beside its denial, and two years for one tree
    let kinds = [
        ("agrees", Found::Agrees),
        ("denied", Found::Denied),
        ("two_values", Found::TwoValues),
    ];
    for (said, found) in kinds {
        let found_list = both.findings(found, 0, 10)?;
        println!("{said}: {}", both.count(found));
        for f in found_list {
            println!("  {} / {}", w.told(&f.first()), w.told(&f.second()));
        }
    }
    // a list of findings has its bytes, a line filled to 8 and 184 bytes a finding
    let agrees = both.findings(Found::Agrees, 0, 10)?;
    let digest = findings_digest(&agrees);
    let listed = format!(
        "{} bytes, digest {}",
        findings_bytes(&agrees).len(),
        &digest[..16]
    );
    println!("the agreements as a list: {listed}");

    // the checkers trust no join and no finding: a join that lost Ben's elm, and the
    // agreements without their first, are refused; a recount past its budget is not made
    println!("the join: {}", verdict(&verify_merge(&ann, &ben, &both)));
    let mut kept: Vec<Fact> = ann_notes.to_vec();
    kept.extend(
        ben_notes
            .iter()
            .enumerate()
            .filter(|(i, _)| *i != 2)
            .map(|(_, f)| *f),
    );
    let lost = w.store(&kept, 8)?;
    println!(
        "a join without Ben's elm: {}",
        verdict(&verify_merge(&ann, &ben, &lost))
    );
    println!(
        "the agreements: {}",
        verdict(&verify(&both, Found::Agrees, &agrees, 100)?)
    );
    let short = verify(&both, Found::Agrees, &agrees[1..], 100)?;
    println!("one agreement missing: {}", verdict(&short));
    println!(
        "a budget of 2: {}",
        refusal(verify(&both, Found::Agrees, &agrees, 2))
    );

    // refused: two notebooks over two tables, and a join of more notes than either may hold
    let other = Names::new(&["oak", "ash"], 16)?;
    let elsewhere = Store::new(&other, &[], 4)?;
    println!("another table: {}", refusal(merge(&ann, &elsewhere)));
    let small = w.store(&ben_notes[..1], 4)?;
    let full = w.store(&ann_notes, 4)?;
    println!("five notes in four: {}", refusal(merge(&full, &small)));
    Ok(())
}
