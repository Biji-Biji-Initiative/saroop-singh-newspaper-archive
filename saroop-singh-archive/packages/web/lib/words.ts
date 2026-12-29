/** The notes are typed with plain quotation marks. This sets them the way a printer would. */
export function typeset(text: string) {
  return text
    .replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d")
    .replace(/(^|[\s(])'/g, "$1\u2018").replace(/'/g, "\u2019");
}

/** Words as the search compares them, so VIOBA finds V.I.O.B.A. and a phone's curly apostrophe finds a plain one. */
export function searchable(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[.'"\u2018\u2019\u201c\u201d]/g, "").replace(/[-\u2013\u2014\s]+/g, " ");
}
