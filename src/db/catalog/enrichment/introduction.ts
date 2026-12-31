import { hashCanonicalJson } from "../identity";
import {
  DESCRIPTION_POLICY_VERSION,
  type ModelDescriptionInput,
} from "./descriptions/types";
import { validateDescriptionCandidate } from "./descriptions/validation";

export type Introduction = {
  workId: string;
  revision: string;
  editor: string;
  notes: readonly { reference: string; fact: string }[];
  sentences: readonly { text: string; notes: readonly number[] }[];
};

export type CopyReview = {
  draft: Introduction;
  reviewer: string;
  digest: string;
  model: ModelDescriptionInput["model"];
};

// Validate a proposed draft for editorial preview. This neither records a
// decision nor makes a candidate eligible for public projection.
export function reviewedIntroduction(
  workId: string,
  review: CopyReview,
  createdAt: number,
) {
  const { draft, reviewer, digest } = review;
  const policy = DESCRIPTION_POLICY_VERSION;
  if (
    !reviewer.trim() ||
    reviewer === draft.editor ||
    draft.workId !== workId ||
    digest !== hashCanonicalJson({ draft, policy })
  )
    throw new Error("Missing or stale independent description review");
  const parents = draft.notes.map(({ reference, fact }) => ({
    id: hashCanonicalJson({ workId, reference, fact }),
    workId,
    entityType: "work",
    entityId: workId,
    fieldKey: "work.description",
    value: fact,
    sourceText: fact,
    eligible: Boolean(reference.trim() && fact.trim()),
    unresolvedConflict: false,
  }));
  const text = draft.sentences.map((row) => row.text).join(" ");
  const validation = validateDescriptionCandidate({
    parents,
    candidate: {
      workId,
      text,
      createdAt,
      descriptionClass: "model_assisted_candidate",
      sourceRecordId: digest,
      sourceRevision: draft.revision,
      sourcePolicyVersion: "bukie-editorial-2026-07-28",
      descriptionPolicyVersion: policy,
      claims: draft.sentences.map((row) => ({
        text: row.text,
        parentObservationIds: row.notes.map((i) => parents[i]?.id ?? ""),
      })),
      model: review.model,
      comparisonTexts: [],
    },
  });
  if (validation.rejectionCodes.length)
    throw new Error(
      `Description review refused: ${validation.rejectionCodes.join(", ")}`,
    );
  return text;
}
