import {
  canonicalJson,
  deterministicCatalogId,
  hashCanonicalJson,
} from "../identity";
import type { CatalogImportGraph } from "../importer";
import { normalizeValidIsbn, parsePartialDate } from "../normalize";
import { sourcePolicyAllowsFieldDisplay } from "../policy-eligibility";
import type { CatalogFieldKey } from "../values";

export type PrintReview = {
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
  inheritedYear?: string;
  retainWorkYear?: boolean;
  jacket: { objectKey: string; scope: "work" | "edition"; decision: string };
};

export function applyPrintReview(
  graph: CatalogImportGraph,
  evidence: PrintReview,
) {
  const { revision, retrievedAt, workId, editionId } = evidence;
  const work = graph.works.find((row) => row.id === workId);
  const edition = graph.editions.find((row) => row.id === editionId);
  const authors = graph.workAuthors.filter((row) => row.workId === workId);
  const category = graph.workCategories.find(
    (row) => row.workId === workId && row.isPrimary,
  );
  const jacket = graph.editionCovers.find(
    (row) => row.editionId === editionId && row.isPrimary,
  );

  const { paperback, original } = evidence;
  const isbn = normalizeValidIsbn(paperback.isbn);
  const identifiers = graph.editionIdentifiers.filter(
    (row) => row.editionId === editionId || row.valueNormalized === isbn?.value,
  );
  const priorYear = evidence.inheritedYear;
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
    isbn?.scheme !== "isbn13" ||
    publication?.precision !== "day" ||
    parsePartialDate(original.date)?.precision !== "year" ||
    !Number.isSafeInteger(paperback.pages) ||
    paperback.pages <= 0 ||
    (evidence.retainWorkYear
      ? work.firstPublicationDate !== original.date ||
        work.firstPublicationPrecision !== original.precision
      : work.firstPublicationDate !== null) ||
    edition.publicationDate !== (priorYear ?? null) ||
    edition.format !== null ||
    edition.pages !== null ||
    (priorYear
      ? identifiers.length !== 1 ||
        identifiers[0].editionId !== editionId ||
        identifiers[0].scheme !== isbn.scheme ||
        identifiers[0].valueNormalized !== isbn.value ||
        !identifiers[0].isPrimary ||
        edition.publicationPrecision !== "year"
      : identifiers.length !== 0) ||
    graph.editionLanguages.some((row) => row.editionId === editionId) ||
    graph.editionPublishers.some((row) => row.editionId === editionId)
  ) {
    throw new Error(
      "Print review refused because the identity or baseline changed",
    );
  }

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
  const select = openReview(graph, evidence, {
    work: workId,
    edition: editionId,
    publisher: publisherId,
  });
  if (!evidence.retainWorkYear)
    select(
      "work.first_publication_date",
      { date: original.date, precision: original.precision },
      "original",
    );
  select(
    "edition.publication_date",
    paperback.publication,
    "paperback.publication",
    priorYear ? { date: priorYear, precision: "year" } : undefined,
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
  if (!priorYear)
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

  if (!evidence.retainWorkYear)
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
  if (!priorYear)
    graph.editionIdentifiers.push({
      editionId,
      id: identifierId,
      scheme: isbn.scheme,
      valueNormalized: isbn.value,
      valueDisplay: isbn.value,
      isPrimary: true,
    });
}

export function openReview(
  graph: CatalogImportGraph,
  evidence: {
    revision: string;
    retrievedAt: number;
    actorRef: string;
    reason: string;
  },
  targets: Partial<Record<"work" | "edition" | "publisher", string>>,
) {
  const { revision, retrievedAt, actorRef, reason } = evidence;
  const source = graph.metadataSources.find(
    (row) => row.key === "bukie_curated",
  );
  if (source?.approvalState !== "approved")
    throw new Error("Unapproved review source");
  const sourcePolicy = source.metadataPolicy as string;
  const sourceRecordId = deterministicCatalogId(
    "source_record",
    revision,
    hashCanonicalJson(evidence),
  );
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
    expectedPrior?: unknown,
  ) {
    const entityType = fieldKey.split(".")[0] as keyof typeof targets;
    const entityId = targets[entityType];
    if (!entityId) throw new Error("Missing review target");
    const head = graph.fieldResolutionHeads.find(
      (row) =>
        row.entityId === entityId &&
        row.entityType === entityType &&
        row.fieldKey === fieldKey,
    );
    const previous =
      head &&
      graph.fieldResolutions.find((row) => row.id === head.resolutionId);
    const imported =
      expectedPrior !== undefined &&
      previous?.state === "present" &&
      graph.fieldObservations.some(
        (row) =>
          row.id === previous.selectedObservationId &&
          row.entityId === entityId &&
          row.fieldKey === fieldKey &&
          row.provenanceKind === "imported" &&
          row.state === "active" &&
          row.valueJson === canonicalJson(expectedPrior),
      );
    if (
      (expectedPrior !== undefined
        ? !imported
        : head
          ? previous?.state !== "missing"
          : entityType === "edition" || fieldKey === "work.description") ||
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

  return select;
}
