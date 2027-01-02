/** Every page a visitor can open, in the order of the menu. The header and the footer both read it. */
export const pages: { href: string; label: string; short?: string; note: string }[] = [
  { href: "/", label: "His story", short: "Story", note: "The film, from the first clipping to the last" },
  { href: "/gallery", label: "The photographs", short: "Photographs", note: "Swipe through them and every version" },
  { href: "/half-mile", label: "The record half-mile", note: "Run it again, and how four papers told it" },
  { href: "/timeline", label: "Timeline", note: "Year by year, each step with its clipping" },
  { href: "/articles", label: "The clippings", short: "Clippings", note: "Search them, and read each scan" },
  { href: "/remember", label: "Add a memory", note: "One line is enough, with no account" },
  { href: "/about", label: "About this archive", note: "Who keeps it, and how to read a clipping" },
];
