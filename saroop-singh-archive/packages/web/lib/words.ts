/** The notes are typed with plain quotation marks. This sets them the way a printer would. */
export function typeset(text: string) {
  return text
    .replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d")
    .replace(/(^|[\s(])'/g, "$1\u2018").replace(/'/g, "\u2019");
}

/** How many letters have to change to turn one word into the other. */
function lettersApart(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** A word as it is said, near enough: Sarup and Saroop are one name, and so are Tomas and Thomas. */
const said = (word: string) => word.replace(/oo/g, "u").replace(/ee|ea|ie/g, "i").replace(/ph/g, "f").replace(/th/g, "t").replace(/(.)\1+/g, "$1");

/** Whether two words are near enough to be one word spelt two ways: railways, hocky, Swaroop. */
export function soundsLike(typed: string, printed: string): boolean {
  // A year is either right or wrong.
  if (typed.length < 4 || printed.length < 4 || typed[0] !== printed[0] || /\d/.test(typed)) return false;
  return lettersApart(said(typed), said(printed)) <= (Math.min(typed.length, printed.length) > 7 ? 2 : 1);
}

/** Words as the search compares them, so VIOBA finds V.I.O.B.A. and a phone's curly apostrophe finds a plain one. */
export function searchable(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[.'"\u2018\u2019\u201c\u201d]/g, "").replace(/[-\u2013\u2014\s]+/g, " ");
}
