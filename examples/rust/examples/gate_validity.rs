use fastwsp::ground::gate::{check, Candidate, Gate, Value, Written};
use fastwsp::make::data::from_rule;

fn names(gates: Vec<Gate>) -> String {
    if gates.is_empty() {
        return "passes".into();
    }
    gates.iter().map(|g| g.name()).collect::<Vec<_>>().join(" ")
}

fn main() {
    let d5 = Candidate::from(&from_rule("D5", None).unwrap().reference);
    let odd = Candidate::Layers(vec![Written {
        w: vec![vec![Value::Float(1.0), Value::Float(f64::NAN)]],
        b: vec![Value::Float(2e7)],
        act: "linear".into(),
    }]);
    println!("reference: {}", names(check(&d5, 3, 3, 57)));
    println!("at most 50: {}", names(check(&d5, 3, 3, 50)));
    println!("two outputs: {}", names(check(&d5, 3, 2, 57)));
    println!("NaN and 2e7: {}", names(check(&odd, 2, 1, 57)));
}
