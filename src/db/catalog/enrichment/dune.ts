import type { Introduction } from "./introduction";

const originalSource = "https://sf-encyclopedia.com/entry/dune_series";
export const dune = {
  workId: "7adeda04-34e2-5a7d-a101-de0578138b29",
  editionId: "0a33fac7-b0ce-52c7-8899-64592a1a37de",
  title: "Dune",
  author: "Frank Herbert",
  retrievedAt: Date.UTC(2026, 11, 31),
  original: {
    date: "1965",
    references: [
      originalSource,
      "https://sf-encyclopedia.com/gallery.php?id=Herbert-Dune.jpg",
    ],
  },
  paperback: {
    isbn: "9780441172719",
    reference:
      "https://www.penguinrandomhouse.com/books/352036/dune-movie-tie-in-by-frank-herbert/9780441172719/",
    languageReference: "https://portersquarebooks.com/book/9780441172719",
    format: "paperback",
    pages: 896,
    language: { tag: "en", label: "English" },
    publisher: "Ace",
    // The publisher explicitly labels this as a publication date. Keep the
    // date resolver and period filters together when promoting the edition.
    publication: { date: "1990-09-01", precision: "day" },
  },
} as const;

export const duneDraft = {
  workId: dune.workId,
  revision: "dune-introduction-v1",
  editor: "codex:assisted-draft",
  notes: [
    {
      reference: "https://dunenovels.com/dune/",
      fact: "Young Paul is heir to the family sent to rule Arrakis. Its spice can extend life.",
    },
    {
      reference: originalSource,
      fact: "Giant sandworms, the desert ecosystem and competing political interests shape the novel.",
    },
    {
      reference:
        "https://www.penguinrandomhouse.com/series/KTS/las-cronicas-de-dune/",
      fact: "The Fremen have made a home on the desert world.",
    },
    {
      reference: dune.paperback.reference,
      fact: "Herbert explores the politics and environment of Arrakis through Paul and his family.",
    },
  ],
  sentences: [
    {
      text: "On Arrakis, a fortune can lie just beneath your feet.",
      notes: [0, 1],
    },
    { text: "So can a sandworm.", notes: [1] },
    {
      text: "Paul Atreides is still a boy when his family is sent to govern the desert planet that produces spice, a substance prized for its power to prolong life.",
      notes: [0],
    },
    {
      text: "To the great houses competing for control of the planet, Arrakis is a prize.",
      notes: [0, 1],
    },
    { text: "To the Fremen, it is home.", notes: [2] },
    {
      text: "Frank Herbert follows Paul into a world where the people who understand the desert best have very different ideas about its future from those who claim to own it.",
      notes: [1, 2, 3],
    },
  ],
} as const satisfies Introduction;

export const dunePrint = {
  ...dune,
  revision: "dune-2027-01-01.v1",
  category: "Science Fiction",
  actorRef: "catalog:161",
  reason:
    "Ace and Porter Square Books identify the September 1990 paperback. The novel first appeared in 1965.",
  original: { ...dune.original, precision: "year" },
  jacket: {
    objectKey: "/covers/c44b0f05-536d-4ce2-a6d5-75a2614ec119.webp",
    scope: "edition",
    decision: "Retain the verified edition jacket from the cover review.",
  },
  inheritedYear: "1965",
} as const;
