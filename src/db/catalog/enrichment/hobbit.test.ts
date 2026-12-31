import { expect, it } from "vitest";
import baseCatalog from "../../../../artifacts/catalog";
import {
  buildCatalogImportGraph,
  legacyBooksToImportRecords,
} from "../importer";

const workId = "6c05761a-fc8b-53a1-a162-0c2530655735";

it("keeps the original year independent of the selected paperback", () => {
  const graph = buildCatalogImportGraph(
    legacyBooksToImportRecords(baseCatalog),
  );
  const work = graph.works.find((row) => row.id === workId);
  expect(work?.firstPublicationDate).toBe("1937");
  const edition = graph.editions.find(
    (row) => row.id === work?.preferredEditionId,
  );
  expect(edition).toMatchObject({
    workId,
    publicationDate: "1986-07-12",
    format: "paperback",
    pages: 320,
  });
  expect(
    graph.editionIdentifiers.find((row) => row.editionId === edition?.id)
      ?.valueNormalized,
  ).toBe("9780345339683");
}, 15000);
