use fastwsp::ground::seed::Seed;

fn main() {
    let seed = Seed(20261204);
    let split = seed.stream("data.split");
    for k in [0, 1, 2, 1000000] {
        println!("data.split {k} {}", split.at(k));
    }
    println!("net.random 0 {}", seed.stream("net.random").at(0));
}
