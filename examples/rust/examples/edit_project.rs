use fastwsp::ground::edit::{apply, project_out};
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};

fn main() {
    let net = parse("arch 2-3 linear\nL1.W[:, :] = [3, 1, 0, 1, 0, 1]").unwrap();
    let d = [1, 2, 2].map(Rational::integer);
    let edit = project_out(&net, "L1", &d, &[0]).unwrap();
    println!("{edit}");
    let projected = apply(&net, &edit).unwrap();
    println!("{}", render(&projected, Layout::Dense, Digits::Exact));
}
