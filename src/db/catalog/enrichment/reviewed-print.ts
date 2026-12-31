import {
  canonicalJson,
  deterministicCatalogId,
  hashCanonicalJson,
} from "../identity";
import type { CatalogImportGraph } from "../importer";
import { normalizeValidIsbn, parsePartialDate } from "../normalize";
import { sourcePolicyAllowsFieldDisplay } from "../policy-eligibility";
import type { CatalogFieldKey } from "../values";

import { type CopyReview, reviewedIntroduction } from "./introduction";

export type PrintReview = {
  introduction?: CopyReview;
  revision: string;
  retrievedAt: number;
  actorRef: string;
  reason: string;
  workId: string;
  editionId: string;
  title: string;
  author: string;
  category: string;
  original: { date: string; precision: "year"; references: readonly string[] };
  paperback: {
    reference: string;
    isbn: string;
    publication: { date: string; precision: "day" };
    publisher: string;
    pages: number;
    format: "paperback";
    language: { tag: string; label: string };
    languageReference: string;
  };
  jacket: { objectKey: string; scope: "work"; decision: string };
};

export function applyPrintReview(
  graph: CatalogImportGraph,
  evidence: PrintReview,
) {
  const { revision, retrievedAt, actorRef, reason, workId, editionId } =
    evidence;
  const work = graph.works.find((row) => row.id === workId);
  const edition = graph.editions.find((row) => row.id === editionId);
  const authors = graph.workAuthors.filter((row) => row.workId === workId);
  const category = graph.workCategories.find(
    (row) => row.workId === workId && row.isPrimary,
  );
  const jacket = graph.editionCovers.find(
    (row) => row.editionId === editionId && row.isPrimary,
  );
  const source = graph.metadataSources.find(
    (row) => row.key === "bukie_curated",
  );
  const { paperback, original } = evidence;
  const isbn = normalizeValidIsbn(paperback.isbn);
  const publication = parsePartialDate(paperback.publication.date);
  if (
    !work ||
    !edition ||
    work.preferredTitle !== evidence.title ||
    work.preferredEditionId !== editionId ||
    edition.workId !== workId ||
    authors.length !== 1 ||
    authors[0].role !== "author" ||
    !graph.authors.some(
      (row) =>
        row.id === authors[0].authorId && row.displayName === evidence.author,
    ) ||
    !graph.categories.some(
      (row) =>
        row.id === category?.categoryId && row.label === evidence.category,
    ) ||
    !graph.coverAssets.some(
      (row) =>
        row.id === jacket?.coverAssetId &&
        row.objectKey === evidence.jacket.objectKey &&
        row.state === "available",
    ) ||
    !source ||
    source.approvalState !== "approved" ||
    isbn?.scheme !== "isbn13" ||
    publication?.precision !== "day" ||
    parsePartialDate(original.date)?.precision !== "year" ||
    !Number.isSafeInteger(paperback.pages) ||
    paperback.pages <= 0 ||
    work.firstPublicationDate !== null ||
    edition.publicationDate !== null ||
    edition.format !== null ||
    edition.pages !== null ||
    graph.editionIdentifiers.some(
      (row) =>
        row.editionId === editionId || row.valueNormalized === isbn.value,
    ) ||
    graph.editionLanguages.some((row) => row.editionId === editionId) ||
    graph.editionPublishers.some((row) => row.editionId === editionId)
  ) {
    throw new Error(
      "Print review refused because the identity or baseline changed",
    );
  }

  const copy =
    evidence.introduction &&
    reviewedIntroduction(workId, evidence.introduction, retrievedAt);
  if (copy && work.description !== null)
    throw new Error("Existing description requires a separate review");
  const sourcePolicy = source.metadataPolicy as string;
  const sourceRecordId = deterministicCatalogId(
    "source_record",
    revision,
    hashCanonicalJson(evidence),
  );
  const publisherId = deterministicCatalogId(
    "publisher",
    revision,
    paperback.publisher,
  );
  const identifierId = deterministicCatalogId(
    "edition_identifier",
    revision,
    isbn.value,
  );
  const language = paperback.language;
  const existingLanguage = graph.languages.find(
    (row) => row.tag === language.tag,
  );
  if (existingLanguage && existingLanguage.label !== language.label)
    throw new Error("Conflicting language label");
  const targets = { work: workId, edition: editionId, publisher: publisherId };
  graph.sourceRecords.push({
    id: sourceRecordId,
    sourceId: source.id,
    recordKey: revision,
    sourceRevision: revision,
    sourceModifiedAt: null,
    retrievedAt,
    payloadJson: canonicalJson(evidence),
    payloadHash: hashCanonicalJson(evidence),
    importerVersion: null,
    sourceRowHash: null,
    state: "active",
  });
  for (const [entityType, entityId] of Object.entries(targets)) {
    graph.sourceRecordLinks.push({
      sourceRecordId,
      entityType,
      entityId,
      matchKind: "curated",
      mappingConfidence: 1,
      state: "active",
      actorRef,
      reason,
      createdAt: retrievedAt,
    });
  }

  function select(
    fieldKey: CatalogFieldKey,
    value: unknown,
    sourcePath: string,
  ) {
    const entityType = fieldKey.split(".")[0] as keyof typeof targets;
    const entityId = targets[entityType];
    const head = graph.fieldResolutionHeads.find(
      (row) =>
        row.entityId === entityId &&
        row.entityType === entityType &&
        row.fieldKey === fieldKey,
    );
    const previous =
      head &&
      graph.fieldResolutions.find((row) => row.id === head.resolutionId);
    if (
      (head ? previous?.state !== "missing" : entityType === "edition") ||
      !sourcePolicyAllowsFieldDisplay(sourcePolicy, fieldKey)
    ) {
      throw new Error(`Print review refused for ${fieldKey}`);
    }
    const observationId = deterministicCatalogId(
      "field_observation",
      sourceRecordId,
      fieldKey,
    );
    const resolutionId = deterministicCatalogId(
      "field_resolution",
      revision,
      observationId,
    );
    graph.fieldObservations.push({
      id: observationId,
      sourceRecordId,
      entityType,
      entityId,
      fieldKey,
      valueJson: canonicalJson(value),
      comparisonHash: hashCanonicalJson(value),
      provenanceKind: "curated",
      sourcePath,
      sourceModifiedAt: null,
      retrievedAt,
      mappingConfidence: 1,
      state: "active",
      actorRef,
      reason,
      derivationName: null,
      derivationVersion: null,
      parentIdsJson: null,
    });
    graph.fieldResolutions.push({
      id: resolutionId,
      entityType,
      entityId,
      fieldKey,
      selectedObservationId: observationId,
      previousResolutionId: previous?.id ?? null,
      state: "present",
      reason,
      actorRef,
      resolverVersion: revision,
      resolvedAt: retrievedAt,
    });
    if (head) head.resolutionId = resolutionId;
    else
      graph.fieldResolutionHeads.push({
        entityType,
        entityId,
        fieldKey,
        resolutionId,
      });
  }

  select(
    "work.first_publication_date",
    { date: original.date, precision: original.precision },
    "original",
  );
  select(
    "edition.publication_date",
    paperback.publication,
    "paperback.publication",
  );
  select("edition.format", paperback.format, "paperback.format");
  select("edition.pages", paperback.pages, "paperback.pages");
  select("publisher.display_name", paperback.publisher, "paperback.publisher");
  select(
    "edition.publishers",
    [{ id: publisherId, name: paperback.publisher, position: 0 }],
    "paperback.publisher",
  );
  select(
    "edition.languages",
    [{ ...language, position: 0 }],
    "paperback.language",
  );
  select(
    "edition.identifiers",
    [
      {
        id: identifierId,
        scheme: isbn.scheme,
        value: isbn.value,
        isPrimary: true,
      },
    ],
    "paperback.isbn",
  );

  if (copy) {
    select("work.description", copy, "introduction");
    work.description = copy;
  }
  Object.assign(work, {
    firstPublicationDate: original.date,
    firstPublicationPrecision: original.precision,
    firstPublicationSortDate: `${original.date}-01-01`,
    updatedAt: retrievedAt,
  });
  Object.assign(edition, {
    publicationDate: publication.value,
    publicationPrecision: publication.precision,
    publicationSortDate: publication.sortDate,
    format: paperback.format,
    pages: paperback.pages,
    updatedAt: retrievedAt,
  });
  graph.publishers.push({ id: publisherId, displayName: paperback.publisher });
  graph.editionPublishers.push({
    editionId,
    publisherId,
    position: 0,
    role: "publisher",
  });
  if (!existingLanguage) graph.languages.push({ ...language });
  graph.editionLanguages.push({
    editionId,
    languageTag: language.tag,
    position: 0,
  });
  graph.editionIdentifiers.push({
    editionId,
    id: identifierId,
    scheme: isbn.scheme,
    valueNormalized: isbn.value,
    valueDisplay: isbn.value,
    isPrimary: true,
  });
}
