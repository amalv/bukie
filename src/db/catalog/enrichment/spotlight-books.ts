import type { Introduction } from "./introduction";
import type { PrintReview } from "./reviewed-print";

const melville = "https://standardebooks.org/ebooks/herman-melville/moby-dick";
const mystery =
  "https://www.penguinrandomhouse.com/books/304337/faithful-place-by-tana-french/9780143119494/";
const series =
  "https://www.penguinrandomhouse.com/series/MSQ/dublin-murder-squad/";
const memoir =
  "https://www.penguinrandomhouse.com/books/537515/born-a-crime-by-trevor-noah/9780399588198/";
const interview =
  "https://www.wosu.org/2016-12-16/trevor-noah-says-he-grew-up-in-the-shadow-of-a-giant-his-mom";

// US product details for the named ISBN. Legacy keys guard the imported
// identity only. The existing #143 work projections remain authoritative.
const review = {
  actorRef: "catalog:codex/issue-164",
  retrievedAt: Date.UTC(2027, 0, 2),
  reason:
    "Select the US paperback using the publisher’s ISBN-specific product details and a separate language check.",
  retainWorkYear: true,
} as const;
const english = {
  format: "paperback",
  language: { tag: "en", label: "English" },
} as const;
const jacket = (objectKey: string) => ({
  objectKey,
  scope: "work" as const,
  projectionOnly: true,
  decision:
    "Preserve the #143 representative cover. No exact printing or additional rights claimed.",
});
const moby = {
  ...review,
  revision: "moby-dick-print-v1",
  workId: "00a218bd-3005-59cd-9c23-13efb48abe5a",
  editionId: "7b783059-d299-53ac-b49d-56f39253125d",
  title: "Moby-Dick",
  author: "Herman Melville",
  category: "Classics",
  original: {
    date: "1851",
    precision: "year",
    references: ["https://www.wikidata.org/wiki/Q174596", melville],
  },
  paperback: {
    ...english,
    reference:
      "https://www.penguinrandomhouse.com/books/323502/moby-dick-by-herman-melville/9780142437247/",
    languageReference:
      "https://uk.bookshop.org/p/books/moby-dick-or-the-whale-herman-melville/debcf8657fdd20d2?ean=9780142437247",
    publisher: "Penguin Classics",
    pages: 720,
    isbn: "9780142437247",
    publication: { date: "2002-12-31", precision: "day" },
  },
  jacket: jacket("/covers/a8f901a5-6b85-500d-910a-5c47d0c3971a.webp"),
} as const satisfies PrintReview;

const faithful = {
  ...review,
  revision: "faithful-place-print-v1",
  workId: "0100088c-3aca-5e52-9e7a-fb89192e9248",
  editionId: "b2b645ad-7a26-552c-9a43-b93c88bfa419",
  title: "Faithful Place",
  author: "Tana French",
  category: "Mystery & Thriller",
  original: {
    date: "2010",
    precision: "year",
    references: ["https://www.wikidata.org/wiki/Q5431286", mystery],
  },
  paperback: {
    ...english,
    reference: mystery,
    languageReference:
      "https://bookshop.org/p/books/faithful-place-a-novel-tana-french/d41baa24032efb4b?ean=9780143119494",
    publisher: "Penguin Books",
    pages: 416,
    isbn: "9780143119494",
    publication: { date: "2011-06-28", precision: "day" },
  },
  jacket: jacket("/covers/408ab9ec-43d5-5845-a94d-ccc63eb10ee4.webp"),
} as const satisfies PrintReview;

const born = {
  ...review,
  revision: "born-a-crime-print-v1",
  workId: "03ac5ae7-dcf1-5fe7-b6ac-b8f171459fb3",
  editionId: "cfc97db0-2ed8-51eb-9d0f-a5dfc53d2253",
  title: "Born a Crime",
  author: "Trevor Noah",
  category: "Non-Fiction",
  original: {
    date: "2016",
    precision: "year",
    references: ["https://www.wikidata.org/wiki/Q29831237", memoir],
  },
  paperback: {
    ...english,
    reference: memoir,
    languageReference:
      "https://www.thebookco.com/born-a-crime-stories-from-a-south-african-childhood-9780399588198/",
    publisher: "One World",
    pages: 336,
    isbn: "9780399588198",
    publication: { date: "2019-02-12", precision: "day" },
  },
  jacket: jacket("/covers/09004e91-66f4-5e15-bb04-2a67e8602509.webp"),
} as const satisfies PrintReview;

const editor = "codex:assisted-draft";
const mobyDraft = {
  editor,
  workId: moby.workId,
  revision: "moby-dick-introduction-v1",
  notes: [
    {
      reference: melville,
      fact: "Restless Ishmael joins the whaling vessel Pequod in Nantucket before meeting Ahab.",
    },
    {
      reference: melville,
      fact: "The voyage is meant to last three years. Ahab wants revenge on a particular white whale.",
    },
    {
      reference: "https://www.gutenberg.org/files/15/15-h/15-h.htm",
      fact: "Ishmael digresses on whaling work and compares the heads of a sperm whale and a right whale.",
    },
    {
      reference: moby.paperback.reference,
      fact: "Ahab’s obsession drives the voyage and puts his crew at risk.",
    },
  ],
  sentences: [
    {
      text: "Ishmael commits three years of his life to a captain he has yet to meet.",
      notes: [0, 1],
    },
    {
      text: "Tired of life ashore, he signs on in Nantucket aboard a whaling ship called the Pequod.",
      notes: [0],
    },
    { text: "He expects to hunt whales.", notes: [0] },
    { text: "Captain Ahab has just one in mind.", notes: [1] },
    {
      text: "As Ahab narrows his sights on the white whale, Ishmael’s curiosity runs in the opposite direction.",
      notes: [1, 2],
    },
    {
      text: "He wants to know everything, from the shape of a whale’s head to the work of the men who hunt it.",
      notes: [2],
    },
    {
      text: "The closer Melville brings us to life aboard the ship, the more we stand to lose in Ahab’s pursuit.",
      notes: [2, 3],
    },
  ],
} as const satisfies Introduction;
const faithfulDraft = {
  editor,
  workId: faithful.workId,
  revision: "faithful-place-introduction-v1",
  notes: [
    {
      reference: mystery,
      fact: "At nineteen, Frank expected Rosie Daly to meet him so they could leave Dublin for London. She was absent.",
    },
    {
      reference: mystery,
      fact: "Frank believed she had left him. He stayed away from his family home.",
    },
    {
      reference: series,
      fact: "After twenty-two years, Rosie’s luggage turns up in a fireplace on Frank’s old street. He is now an undercover detective.",
    },
    {
      reference: series,
      fact: "Tana French places Frank and his family at the center of book three in the Dublin Murder Squad sequence.",
    },
  ],
  sentences: [
    {
      text: "For twenty-two years, Frank Mackey has lived with a simple explanation for the night Rosie Daly failed to meet him.",
      notes: [0, 1, 2],
    },
    { text: "He thought she had changed her mind.", notes: [1] },
    {
      text: "At nineteen, he had counted on the two of them starting over in London.",
      notes: [0],
    },
    {
      text: "Now someone has found Rosie’s suitcase behind a fireplace on the street where Frank grew up.",
      notes: [2],
    },
    {
      text: "An undercover detective by trade, Frank is used to passing for someone else.",
      notes: [2],
    },
    {
      text: "Back on Faithful Place, everyone knows exactly who he is.",
      notes: [2, 3],
    },
    {
      text: "Tana French’s third Dublin Murder Squad novel brings him home to a family with its own ideas about what happened.",
      notes: [1, 3],
    },
  ],
} as const satisfies Introduction;
const bornDraft = {
  editor,
  workId: born.workId,
  revision: "born-a-crime-introduction-v1",
  notes: [
    {
      reference: interview,
      fact: "Noah describes using several languages to move between communities and learning from his multilingual mother.",
    },
    {
      reference: memoir,
      fact: "His parents were a Black Xhosa woman and a white Swiss man. Apartheid criminalized their relationship.",
    },
    {
      reference: interview,
      fact: "Family members sometimes concealed Trevor from the police when he was small.",
    },
    {
      reference: memoir,
      fact: "The memoir uses humor to explore growing up in South Africa, mischief and his mother’s determination.",
    },
  ],
  sentences: [
    {
      text: "Trevor Noah could change the way a stranger saw him just by switching languages.",
      notes: [0],
    },
    {
      text: "It was a skill he picked up from his mother, and one he often needed in South Africa.",
      notes: [0, 1],
    },
    {
      text: "Under apartheid, the relationship between his Black mother and white father was illegal.",
      notes: [1],
    },
    {
      text: "As a small boy he sometimes had to hide from the police.",
      notes: [2],
    },
    {
      text: "In this memoir, Noah brings a comedian’s ear to the absurd rules that shaped his childhood.",
      notes: [1, 3],
    },
    {
      text: "His funniest sparring partner is also his fiercest ally, the mother who taught him to talk his way into a room and, when necessary, out of trouble.",
      notes: [0, 3],
    },
  ],
} as const satisfies Introduction;

export const remainingPicks = [
  {
    record: moby,
    draft: mobyDraft,
    prior: undefined,
    digest: "6c609d9d0370b6ebd3e8cf1df7825308f6d5dc5767591a6a6ff34b7af028daef",
  },
  {
    record: faithful,
    draft: faithfulDraft,
    prior: undefined,
    digest: "b27b51eebd8bf2544e26767c7c5666b48c4aec97d17dfebe181c6a1972b39a66",
  },
  {
    record: born,
    draft: bornDraft,
    prior: undefined,
    digest: "b1e3b80cc664d7f821b59002075d97b74fa4258b7da80c8b0ef18cbcbe4b6188",
  },
] as const;
