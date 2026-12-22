// The questions the playground's built-in text comes with (/play/find/), and for each the sentences of that text that
// answer it: 2 for the sentence that answers it best, 1 for one that answers a part of it. The judgments are this
// site's own, made by reading the text and not by any count; a sentence is numbered from 0, in the text's order.
// A question's marks say what a reader wants to know, not how it is worded: they hold while the question is reworded.
export const TOPICS = [
  { q: "Why are the tides high at new moon and full moon?", marks: { 14: 2, 11: 1, 13: 1 } },
  { q: "How does bread rise?", marks: { 3: 2, 4: 1 } },
  { q: "What do worker bees do?", marks: { 21: 2, 20: 1, 22: 1, 23: 1, 24: 1 } },
  { q: "What keeps a dry stone wall standing?", marks: { 27: 2, 29: 1, 30: 1, 31: 1, 32: 1 } },
];
// a topic's marks as a play takes them: a gain a sentence, as far as the last sentence marked
export function marksOf(topic) {
  const m = new Uint8Array(Math.max(-1, ...Object.keys(topic.marks).map(Number)) + 1);
  for (const s in topic.marks) m[+s] = topic.marks[s];
  return m;
}
