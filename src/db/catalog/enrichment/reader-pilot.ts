import type { DetailProvenance, WorkDetail } from "@/features/books/types";
import { deterministicCatalogId } from "../identity";
import { sourcePolicyAllowsFieldDisplay } from "../policy-eligibility";
import type { CatalogQueryExecutor } from "../repository";
import { duneDraft, dunePrint } from "./dune";
import { hobbit, hobbitDraft } from "./hobbit";
import { decideIntroduction } from "./introduction";
import { remainingPicks } from "./spotlight-books";

// Immutable per release. The digest covers policy, revision, exact prose,
// parent links and evidence. A changed input needs a new recorded revision.
export const pilotSelections = [
  {
    record: dunePrint,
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
  ...remainingPicks,
].map(({ record, draft, prior, digest }) => ({
  record,
  draft,
  prior,
  digest,
  decision: decideIntroduction(draft, record.retrievedAt),
  workId: draft.workId,
}));

// Read-only supplements for initialized catalogs. Existing decisions, including
// withdrawals and newer descriptions, take priority over a release manifest.
export async function withReaderPilot(
  work: WorkDetail,
  executor: CatalogQueryExecutor,
): Promise<WorkDetail> {
  const match = pilotSelections.find(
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
  if (!source) {
    // Only the known imported predecessor may survive a source suspension.
    // Never resurrect a withdrawn observation or an unreviewed candidate.
    const current = work.provenance.find(
      (row) => row.field === "work.description",
    );
    if (
      !prior ||
      work.description ||
      current?.state !== "present" ||
      current.evidence?.sourceKey !== "bukie_curated" ||
      current.evidence.sourceApproval !== "suspended"
    )
      return work;
    const [previous] = await executor.query<{
      policy: string | Record<string, unknown>;
      value: string;
    }>(
      `select s.metadata_policy as policy, o.value_json as value
       from field_resolution_heads h
       join field_resolutions r on r.id=h.resolution_id
       join field_resolutions p on p.id=r.previous_resolution_id
         and p.entity_id=h.entity_id and p.entity_type=h.entity_type and p.field_key=h.field_key
       join field_observations o on o.id=p.selected_observation_id
         and o.entity_id=h.entity_id and o.entity_type=h.entity_type and o.field_key=h.field_key
       join source_records sr on sr.id=o.source_record_id
       join metadata_sources s on s.id=sr.source_id
       join source_record_links sl on sl.source_record_id=sr.id and sl.entity_type='work' and sl.entity_id=h.entity_id
       where h.entity_id=${executor.dialect === "postgres" ? "$1" : "?"} and h.field_key='work.description'
       and p.state='present' and o.provenance_kind='imported' and o.state='active'
       and sr.state='active' and sl.state='active' and s.key='legacy_catalog' and s.approval_state='approved'
       and not exists(select 1 from description_candidates where observation_id=o.id)`,
      [work.id],
    );
    return previous &&
      sourcePolicyAllowsFieldDisplay(previous.policy, "work.description") &&
      previous.value ===
        (executor.dialect === "postgres" ? prior : JSON.stringify(prior))
      ? { ...work, description: prior }
      : work;
  }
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
    !("retainWorkYear" in record) &&
    allowed("work.first_publication_date") &&
    !work.firstPublication &&
    (!original || original.state === "missing")
  ) {
    result.firstPublication = { date: record.original.date, precision: "year" };
    recordSource("work.first_publication_date", record.original.references[0]);
  }
  const ed = work.preferredEdition;
  const book = record.paperback;
  if (ed?.id !== record.editionId) return result;
  // Initialized databases can still have an empty edition placeholder. Only
  // fill that exact slot. Never mix a new ISBN with any stored print fact.
  const provisional =
    "retainWorkYear" in record &&
    work.firstPublication?.date === record.original.date &&
    work.primaryCategory?.label === record.category &&
    !ed.identifiers.length &&
    !ed.format &&
    !ed.pages &&
    !ed.publication &&
    !ed.languages.length &&
    !ed.publishers.length &&
    (
      [
        "edition.identifiers",
        "edition.publication_date",
        "edition.format",
        "edition.pages",
        "edition.languages",
        "edition.publishers",
      ] as const
    ).every((field) => head(field)?.state === "missing" && allowed(field));
  if (
    !provisional &&
    (!ed.identifiers.some(
      (i) => i.isPrimary && i.scheme === "isbn13" && i.value === book.isbn,
    ) ||
      head("edition.identifiers")?.state !== "present" ||
      !head("edition.identifiers")?.evidence?.eligible)
  )
    return result;
  const selected = { ...ed };
  if (provisional) {
    selected.cover = undefined;
    selected.identifiers = [
      {
        id: deterministicCatalogId(
          "edition_identifier",
          record.revision,
          book.isbn,
        ),
        value: book.isbn,
        displayValue: book.isbn,
        scheme: "isbn13",
        isPrimary: true,
      },
    ];
    recordSource("edition.identifiers", book.reference);
  }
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
        id: deterministicCatalogId(
          "publisher",
          record.revision,
          book.publisher,
        ),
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
