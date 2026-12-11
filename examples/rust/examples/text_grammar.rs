use fastwsp::ground::text::{parse, render, Digits, Layout};

fn main() {
    let net = parse("arch 2-1 linear\nL1.W[:, :] = [1/2, -3]\nL1.b[:] = [0.25]").unwrap();
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    println!("{}", render(&net, Layout::Sparse, Digits::Exact));

    match parse("arch 2-1 linear\nL1.W[:, :] = [1, 2, 3]\nL1.b[:] = [0]") {
        Ok(_) => println!("read"),
        Err(e) => println!("{} {e}", e.name()),
    }
}
