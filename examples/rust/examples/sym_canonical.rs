use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::sym::{canonical, permute, rescale};

fn main() {
    let net = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1/2, -1, 0, 2]\n\
         L1.b[:] = [0, -1]\n\
         L2.W[:, :] = [2, 3]",
    )
    .unwrap();
    let swapped = permute(&net, "L1", &[1, 0]).unwrap();
    let moved = rescale(&swapped, "L1", 0, &Rational::integer(3)).unwrap();
    let form = canonical(&net).unwrap();
    println!("equal {}", net == moved);
    println!("same canonical form {}", form == canonical(&moved).unwrap());
    println!("{}", render(&form, Layout::Dense, Digits::Exact));
}
