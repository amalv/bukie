import { deterministicCatalogId } from "../identity";
import type { Introduction } from "./introduction";
import type { PrintReview } from "./reviewed-print";

const revision = "hobbit-2026-12-31.v1";
const retrievedAt = Date.UTC(2026, 11, 31);
const actorRef = "catalog:codex/issue-156";
const reason =
  "Match Tolkien’s novel by work identity and the Del Rey paperback by publisher product and ISBN.";
const workId = "6c05761a-fc8b-53a1-a162-0c2530655735";
export const hobbitRecordKey = "08f00517-9028-55c7-b253-f5b7160b3e2a";
const editionId = deterministicCatalogId(
  "edition",
  "legacy_catalog",
  hobbitRecordKey,
);

// Record only independently checked facts and references. No provider payloads or art.
export const hobbit = {
  actorRef,
  reason,
  retrievedAt,
  revision,
  workId,
  editionId,
  title: "The Hobbit",
  author: "J. R. R. Tolkien",
  category: "Fantasy",
  original: {
    date: "1937",
    precision: "year",
    references: [
      "https://www.wikidata.org/wiki/Q74287",
      "https://www.tolkienestate.com/life/timeline-1892-1949/",
    ],
  },
  paperback: {
    reference:
      "https://www.penguinrandomhouse.com/books/179206/the-hobbit-by-jrr-tolkien/",
    isbn: "9780345339683",
    publication: { date: "1986-07-12", precision: "day" },
    publisher: "Del Rey",
    pages: 320,
    format: "paperback",
    language: { tag: "en", label: "English" },
    languageReference:
      "https://www.abebooks.com/9780345339683/Hobbit-Tolkien-J.R.R-0345339681/plp",
  },
  jacket: {
    objectKey: `/covers/${hobbitRecordKey}.webp`,
    scope: "work",
    decision:
      "Existing English jacket matches the title and author. Printing unconfirmed. Retain legacy display policy only.",
  },
} as const satisfies PrintReview;

// Model-assisted draft for editorial review. No approval is implied by inclusion.
export const hobbitDraft = {
  revision: "hobbit-introduction-v1",
  workId,
  editor: "codex:assisted-draft",
  notes: [
    {
      reference:
        "https://media.podcasts.ox.ac.uk/engfac/fantasy_lit/Hobbit_Teaching_Pack.pdf",
      fact: "Bilbo values good meals, predictability and the comforts of home.",
    },
    {
      reference: "src/features/discovery/spotlightPicks.ts",
      fact: "A wizard and thirteen dwarves visit Bilbo to invite him on a journey.",
    },
    {
      reference:
        "https://www.penguinrandomhouse.com/books/179206/the-hobbit-by-jrr-tolkien/",
      fact: "Gandalf suggests the inexperienced Bilbo for a burglary involving the treasure held by Smaug.",
    },
  ],
  sentences: [
    {
      text: "Bilbo Baggins likes to know when his next meal is coming and who will be at the table.",
      notes: [0],
    },
    {
      text: "Then Gandalf turns up with thirteen dwarves and a job offer.",
      notes: [1, 2],
    },
    { text: "They need a burglar.", notes: [2] },
    {
      text: "Bilbo has no experience, and the treasure they want him to steal belongs, for the moment, to a dragon.",
      notes: [2],
    },
    {
      text: "Much of the fun of Tolkien’s adventure comes from seeing a vast and unfamiliar world through the eyes of someone who would quite like to be back in his own kitchen.",
      notes: [0, 1],
    },
  ],
} as const satisfies Introduction;
