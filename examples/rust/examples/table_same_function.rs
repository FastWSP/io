use fastwsp::ground::num::Rational;
use fastwsp::ground::text::parse;
use fastwsp::law::table::same_function;

fn main() {
    let xor = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1, 1, 1, 1]\n\
         L1.b[:] = [0, -1]\n\
         L2.W[:, :] = [1, -2]",
    )
    .unwrap();
    let gap = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1, -1, -1, 1]\n\
         L2.W[:, :] = [1, 1]",
    )
    .unwrap();
    let upto = |n: i128| vec![(0..=n).map(Rational::integer).collect::<Vec<_>>(); 2];
    println!("on 0..1 {}", same_function(&xor, &gap, &upto(1)).unwrap());
    println!("on 0..2 {}", same_function(&xor, &gap, &upto(2)).unwrap());
}
