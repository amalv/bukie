import { presentAuthors } from "../books/presentation";
import type { WorkSummary } from "../books/types";

// Editorial introductions belong to this shelf, never to catalog metadata.
const selections = [
  {
    id: "7adeda04-34e2-5a7d-a101-de0578138b29",
    intro:
      "On the desert planet Arrakis, a young heir walks into a struggle for the most valuable resource in the universe.",
  },
  {
    id: "00a218bd-3005-59cd-9c23-13efb48abe5a",
    intro:
      "Ishmael signs up for a whaling voyage. His captain has one particular whale in mind.",
  },
  {
    id: "6c05761a-fc8b-53a1-a162-0c2530655735",
    intro:
      "A wizard and thirteen dwarves arrive at Bilbo’s door with an invitation to leave the comforts of home.",
  },
  {
    id: "0100088c-3aca-5e52-9e7a-fb89192e9248",
    intro:
      "A suitcase found in Dublin draws detective Frank Mackey back to the street he left behind.",
  },
  {
    id: "03ac5ae7-dcf1-5fe7-b6ac-b8f171459fb3",
    intro:
      "Trevor Noah looks back on growing up in South Africa and the fiercely independent mother who raised him.",
  },
];

export const spotlightIds = selections.map(({ id }) => id);

export function selectSpotlight(works: WorkSummary[]) {
  const byId = new Map(works.map((work) => [work.id, work]));
  return selections.flatMap(({ id, intro }) => {
    const work = byId.get(id);
    if (!work) return [];
    const author = presentAuthors(work)?.full;
    if (!author) return [];
    return [
      {
        id,
        title: work.title,
        author,
        intro,
        category: work.primaryCategory?.label,
        slug: work.primaryCategory?.slug,
        cover: work.cover?.objectKey ?? work.preferredEdition?.cover?.objectKey,
      },
    ];
  });
}
export type SpotlightPick = ReturnType<typeof selectSpotlight>[number];
