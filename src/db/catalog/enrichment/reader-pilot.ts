import type { DetailProvenance, WorkDetail } from "@/features/books/types";
import { deterministicCatalogId } from "../identity";
import { sourcePolicyAllowsFieldDisplay } from "../policy-eligibility";
import type { CatalogQueryExecutor } from "../repository";
import { dune, duneDraft } from "./dune";
import { hobbit, hobbitDraft } from "./hobbit";
import { decideIntroduction } from "./introduction";

// Immutable per release. The digest covers policy, revision, exact prose,
// parent links and evidence. A changed input needs a new recorded revision.
const selections = [
  {
    record: dune,
    draft: duneDraft,
    prior: "A desert planet, a prophecy, and a struggle for spice power.",
    digest: "821a5cba1812693da09de9c4f8017cb00b40883385e27c7e00423e95110edb7e",
  },
  {
    record: hobbit,
    draft: hobbitDraft,
    prior: undefined,
    digest: "75c3fbe3ffb1cb5c201bd253d91443eb1013d2f74e02da1c8e4c2b98b9a0a947",
  },
].map(({ record, draft, prior, digest }) => ({
  record,
  prior,
  digest,
  decision: decideIntroduction(draft),
  workId: draft.workId,
}));

// Read-only supplements for initialized catalogs. Existing decisions, including
// withdrawals and newer descriptions, take priority over a release manifest.
export async function withReaderPilot(
  work: WorkDetail,
  executor: CatalogQueryExecutor,
): Promise<WorkDetail> {
  const match = selections.find(
    (entry) => entry.record.workId === work.id && entry.workId === work.id,
  );
  if (!match) return work;
  const { record, prior, digest, decision } = match;
  if (
    work.title !== record.title ||
    work.authors.length !== 1 ||
    work.authors[0].role !== "author" ||
    work.authors[0].name !== record.author
  )
    return work;
  const [source] = await executor.query<{
    policy: string | Record<string, unknown>;
  }>(
    "select metadata_policy as policy from metadata_sources where key = 'bukie_curated' and approval_state = 'approved'",
  );
  if (!source) return work;
  const allowed = (field: DetailProvenance["field"]) =>
    sourcePolicyAllowsFieldDisplay(source.policy, field);
  const result = { ...work, provenance: [...work.provenance] };
  type Field = DetailProvenance["field"];
  const head = (field: Field) =>
    work.provenance.find(
      (row) =>
        row.field === field &&
        row.entityId ===
          (field.startsWith("work.") ? work.id : record.editionId),
    );
  function recordSource(field: Field, reason: string) {
    const entityType = field.startsWith("work.") ? "work" : "edition";
    result.provenance = result.provenance.filter((row) => row !== head(field));
    result.provenance.push({
      field,
      entityType,
      entityId: entityType === "work" ? work.id : record.editionId,
      reason,
      state: "present",
      resolvedAt: record.retrievedAt,
      evidence: {
        sourceKey: "bukie_curated",
        sourceName: "Bukie reader pilot",
        sourceApproval: "approved",
        kind: "curated",
        retrievedAt: record.retrievedAt,
        eligible: true,
      },
    });
  }
  const description = head("work.description");
  const baseline =
    prior === undefined
      ? description?.state === "missing"
      : description?.state === "present" &&
        description.evidence?.eligible &&
        description.evidence.sourceKey === "legacy_catalog";
  if (
    allowed("work.description") &&
    baseline &&
    work.description === prior &&
    decision.state === "eligible" &&
    decision.digest === digest
  ) {
    result.description = decision.text;
    recordSource(
      "work.description",
      `${decision.actor} ${decision.policy} ${digest}`,
    );
  }
  const original = head("work.first_publication_date");
  if (
    allowed("work.first_publication_date") &&
    !work.firstPublication &&
    (!original || original.state === "missing")
  ) {
    result.firstPublication = { date: record.original.date, precision: "year" };
    recordSource("work.first_publication_date", record.original.references[0]);
  }
  const ed = work.preferredEdition;
  const book = record.paperback;
  if (
    ed?.id !== record.editionId ||
    !ed.identifiers.some(
      (i) => i.isPrimary && i.scheme === "isbn13" && i.value === book.isbn,
    ) ||
    head("edition.identifiers")?.state !== "present" ||
    !head("edition.identifiers")?.evidence?.eligible
  )
    return result;
  const selected = { ...ed };
  if (
    !ed.pages &&
    allowed("edition.pages") &&
    head("edition.pages")?.state === "missing"
  ) {
    selected.pages = book.pages;
    recordSource("edition.pages", book.reference);
  }
  if (
    !ed.format &&
    allowed("edition.format") &&
    head("edition.format")?.state === "missing"
  ) {
    selected.format = book.format;
    recordSource("edition.format", book.reference);
  }
  if (
    !ed.languages.length &&
    allowed("edition.languages") &&
    head("edition.languages")?.state === "missing"
  ) {
    selected.languages = [{ ...book.language, position: 0 }];
    recordSource("edition.languages", book.languageReference);
  }
  if (
    !ed.publishers.length &&
    allowed("edition.publishers") &&
    head("edition.publishers")?.state === "missing"
  ) {
    selected.publishers = [
      {
        id: deterministicCatalogId("publisher", "reader-pilot", book.publisher),
        name: book.publisher,
        position: 0,
        role: "publisher",
      },
    ];
    recordSource("edition.publishers", book.reference);
  }
  if (
    allowed("edition.publishers") &&
    selected.publishers.some((p) => p.name === book.publisher)
  )
    result.publisherUrl = book.reference;
  result.preferredEdition = selected;
  result.editions = work.editions.map((row) =>
    row.id === ed.id ? selected : row,
  );
  return result;
}
