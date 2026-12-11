use fastwsp::ground::net::Network;
use fastwsp::ground::num::Rational;
use fastwsp::law::count::{compiled_size, params, Layout};
use fastwsp::make::build::compile_rules;
use fastwsp::make::data::from_rule;

fn size(net: &Network<Rational>) -> u128 {
    let widths: Vec<u64> = net.widths().iter().map(|&w| w as u64).collect();
    params(&widths).unwrap()
}

fn main() {
    // D5: 3 inputs, 3 distinct comparisons, 3 rules, 3 actions
    let d5 = from_rule("D5", None).unwrap();
    let weighted = compiled_size(3, 3, 3, 3, Layout::Weighted).unwrap();
    println!("weighted {weighted} compiled {}", size(&d5.reference));
    let default = d5.default.unwrap();
    let layered = compile_rules(&d5.rules, default, 3, &d5.domain, Layout::Layered).unwrap();
    let predicted = compiled_size(3, 3, 3, 3, Layout::Layered).unwrap();
    println!("layered {predicted} compiled {}", size(&layered));
}
