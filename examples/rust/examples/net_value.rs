use fastwsp::ground::net::{Address, Place};
use fastwsp::ground::text::parse;

fn words<T: ToString>(v: &[T]) -> String {
    v.iter().map(T::to_string).collect::<Vec<_>>().join(" ")
}

fn main() {
    let net = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1, -1, 1/2, 3]\n\
         L1.b[:] = [0, -2]\n\
         L2.W[:, :] = [2, -1]",
    )
    .unwrap();
    let acts: Vec<&str> = net.acts().iter().map(|a| a.name()).collect();
    println!("widths {}", words(&net.widths()));
    println!("acts {}", words(&acts));
    println!("names {}", words(&net.names()));
    for place in [Place::W { row: 1, col: 0 }, Place::B { row: 1 }] {
        let layer = "L1".to_string();
        let at = Address { layer, place };
        println!("{at} = {}", net.get(&at).unwrap());
    }
    println!("weights {}", words(&net.weights()));
}
