use fastwsp::ground::net::Network;
use fastwsp::ground::seed::Seed;
use fastwsp::law::count::signature;
use fastwsp::make::data::from_rule;

fn main() {
    let written = from_rule("D5", None).unwrap().reference;
    let drawn = Network::random(&written.widths(), Seed(20261204), None, None, None).unwrap();
    for (name, net) in [("written", written), ("random", drawn)] {
        let (zeros, distinct) = signature(&net).unwrap();
        println!("{name} zeros {zeros} distinct {distinct}");
    }
}
