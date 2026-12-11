use fastwsp::ground::edit::{apply, Edit};
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::Error;

fn main() {
    let net = parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]").unwrap();
    let edit = Edit::parse("L1.W[:, :] *= 3\nL1.W[0, 1] -= 1\nL1.b[0] = 1/2").unwrap();
    println!("{} statements", edit.len());
    let edited = apply(&net, &edit).unwrap();
    println!("{}", render(&edited, Layout::Dense, Digits::Exact));

    if let Err(Error::GrammarError { errors }) = apply(&net, "L1.W[0, 2] = 1\nL2.b[0] = 0") {
        for (line, reason) in errors {
            println!("line {line}: {reason}");
        }
    }
}
