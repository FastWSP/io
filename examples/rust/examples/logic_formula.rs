use fastwsp::ground::logic::{canonical, clauses, digest, parse, rows, value};
use fastwsp::ground::lp::{feasible, Feasible};
use fastwsp::ground::num::Rational;
use fastwsp::Error;

fn main() -> Result<(), Error> {
    let n = Rational::integer;
    let said = |x: bool| x.to_string();

    // a school trip's rules, written loosely by hand: a whole number of pupils, a real cost
    // and whether a coach is hired, then four claims, each a name and a formula over them
    let loose = [
        "whole pupils",
        "real cost",
        "statement coach",
        "",
        "size:pupils<=40",
        "floor: 30 <= pupils",
        "budget: coach implies cost<300",
        "price: cost = 10 pupils+50",
    ]
    .join("\n")
        + "\n";
    let (names, numbers) = (["size", "floor", "budget", "price"], ["pupils", "cost"]);
    // the text read and written again in its one form, one space between tokens
    let text = canonical(&loose)?;
    println!("the rules in their one form:");
    for line in text.lines() {
        println!("  {line}");
    }
    // the digest is of that form, so the loose text has the same one
    let mark = digest(&text)?;
    let same = said(digest(&loose)? == mark);
    println!("digest {}, the loose text's the same: {same}", &mark[..16]);

    // each claim answered at a full assignment: the coach, then the pupils and the cost
    for coach in [true, false] {
        let answers = value(&text, &[coach], &[n(30), n(350)])?;
        let told: Vec<String> = names
            .iter()
            .zip(&answers)
            .map(|(n, v)| format!("{n} {}", said(*v)))
            .collect();
        let told = told.join(", ");
        println!("coach {}, 30 pupils at 350: {told}", said(coach));
    }

    // a base row written with the numbers' names, a coefficient of 1 left out
    let written = |a: &[Rational], b: &Rational, strict: bool| {
        let mut terms = String::new();
        for (c, name) in a.iter().zip(numbers) {
            let t = c.to_string();
            if t == "0" {
                continue;
            }
            let size = t.trim_start_matches('-');
            let term = if size == "1" {
                name.to_string()
            } else {
                format!("{size} {name}")
            };
            if t.starts_with('-') {
                terms += &if terms.is_empty() {
                    format!("-{term}")
                } else {
                    format!(" - {term}")
                };
            } else {
                terms += &if terms.is_empty() {
                    term
                } else {
                    format!(" + {term}")
                };
            }
        }
        format!("{terms} {} {b}", if strict { "<" } else { "<=" })
    };

    // the normal form: the statements are variables from 1, then each comparison's base row,
    // a · x <= b or a · x < b, then one variable for each joined part
    let normal = clauses(&parse(&text)?)?;
    let (statements, base) = (normal.statements as usize, &normal.rows);
    let last = statements + base.len();
    let first = statements + 1;
    println!("{} base rows, variables {first} to {last}:", base.len());
    for (i, ((a, b), strict)) in base.iter().enumerate() {
        println!("  {}: {}", first + i, written(a, b, *strict));
    }
    // a claim's literal is true exactly when the claim is: a not turns its sign, so floor is
    // not pupils < 30, and a joined part takes a definition, given both ways by its clauses
    let (definitions, found, tops) = (normal.definitions, &normal.clauses, &normal.tops);
    let literals: Vec<String> = tops.iter().map(|t| t.to_string()).collect();
    let (count, literals) = (found.len(), literals.join(" "));
    println!("{definitions} definitions, {count} clauses; the claims' literals {literals}");
    for (name, &top) in names.iter().zip(tops) {
        if top.unsigned_abs() as usize > last {
            let ours = |c: &&Vec<i32>| c.contains(&top) || c.contains(&-top);
            let shown: Vec<String> = found
                .iter()
                .filter(ours)
                .map(|c| {
                    let parts: Vec<String> = c.iter().map(|x| x.to_string()).collect();
                    format!("[{}]", parts.join(" "))
                })
                .collect();
            println!("  {name}, {top}: {}", shown.join(" "));
        }
    }

    // with the coach, budget asks its row 4 to hold; the literals of size and floor, that row
    // and price's two, read off the clauses, give the rows a linear program decides
    for (coach, chosen) in [(true, vec![2, -3, 4, 5, -6]), (false, vec![2, -3, 5, -6])] {
        let (picked, strict) = rows(&text, &chosen)?;
        let answer = feasible(&picked, &strict)?;
        if let Feasible::Point { x, .. } = &answer {
            let (pupils, cost) = (x[0], x[1]);
            println!("coach {}: a point, {pupils} pupils at {cost}", said(coach));
        } else if let Feasible::None { y } = &answer {
            // the rows times y, added: the left sides cancel and the right sides add to t
            let mut t = Rational::ZERO;
            for (v, (_, b)) in y.iter().zip(&picked) {
                t = t.checked_add(&v.checked_mul(b)?)?;
            }
            let shown: Vec<String> = y.iter().map(|v| v.to_string()).collect();
            let shown = shown.join(", ");
            println!("coach {}: none, y = ({shown}), so 0 <= {t}", said(coach));
        }
    }

    // one unreadable line refuses the whole text, and each is named with its number: a
    // declaration after a claim does not read, so cost is not declared where price uses it
    let bad = "whole pupils\nsize: pupils <= forty\nreal cost\nprice: cost = 10 pupils\n";
    if let Err(Error::GrammarError { errors }) = canonical(bad) {
        println!("a text with a word for a number:");
        for (line, reason) in errors {
            println!("  line {line}: {reason}");
        }
    }
    Ok(())
}
