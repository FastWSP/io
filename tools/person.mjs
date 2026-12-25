// a person's id, which tools/site.mjs and tools/library.mjs both use: the family name and the initials, ascii and
// lower case, and the number a second person written otherwise takes ("A. Dasgupta" and "A. DasGupta")
// a name written out counts as its initial ("Jack" is J, "Richard M." R M), so every id is the family name and the initials
export const personId = (p) => `${p.family}-${p.given.replace(/([A-Z])[a-z]+(?![a-z.])/g, "$1").replace(/[^A-Za-z]/g, "")}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") + (p.also ? `-${p.also}` : "");
