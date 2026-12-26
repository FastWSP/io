use fastwsp::ground::vec::Int8Vectors;

fn list<T: ToString>(v: impl IntoIterator<Item = T>) -> String {
    format!(
        "[{}]",
        v.into_iter()
            .map(|x| x.to_string())
            .collect::<Vec<_>>()
            .join(", ")
    )
}

fn main() -> Result<(), fastwsp::Error> {
    // three vectors of 4 dimensions as int8 codes, each with one dyadic scale m * 2^e
    // whose 127 times holds its peak
    let values = [
        0.5, -1.25, 3.0, 0.1, 1.0, -2.5, 6.0, 0.2, -3.0, 0.0, 1.5, 2.0,
    ];
    let v = Int8Vectors::from_f64(4, &values)?;
    println!(
        "{} vectors of {}: codes {}",
        v.len(),
        v.dim(),
        list(v.codes().iter())
    );
    for i in 0..v.len() {
        let (m, e) = v.scale(i)?;
        println!(
            "  vector {i}: codes {}, scale {m} * 2^{e}",
            list(v.row(i)?.iter())
        );
    }

    // between two vectors, exact: the codes' dot product, their cosine, and the similarity
    // with its bound, so the dot product of the vectors read
    // (0.5 * 1 + 1.25 * 2.5 + 3 * 6 + 0.1 * 0.2 = 21.645) lies within the bound
    let (s, b) = (v.similarity(0, &v, 1)?, v.bound(0, &v, 1)?);
    println!(
        "codes dot {}; similarity {:.6} within {:.6}",
        v.code_dot(0, &v, 1)?,
        s.to_f64(),
        b.to_f64()
    );
    let shown = |c: Vec<Option<i128>>| {
        list(
            c.into_iter()
                .map(|x| x.map_or("None".to_string(), |y| y.to_string())),
        )
    };
    println!(
        "cosines of vector 0, at 16 places: {}",
        shown(v.cosines(0, &v, 16)?)
    );

    // the hashing trick's counts, sparsely: only the pairs cross,
    // and a vector of zeros has no cosine
    let sparse = Int8Vectors::from_sparse(6, &[vec![(0, 2), (3, -1)], vec![(1, 1)], vec![]])?;
    let cos = shown(sparse.cosines(0, &sparse, 16)?);
    println!("from pairs: {} cosines {cos}", list(sparse.codes().iter()));
    let back = if Int8Vectors::read(&v.bytes())? == v {
        "yes"
    } else {
        "no"
    };
    println!(
        "{} bytes, digest {}..., read back the same: {back}",
        v.bytes().len(),
        &v.digest()[..16]
    );
    Ok(())
}
