import { hashCanonicalJson } from "../identity";
import { DESCRIPTION_POLICY_VERSION } from "./descriptions/types";
import { validateDescriptionCandidate } from "./descriptions/validation";

export type Introduction = {
  workId: string;
  revision: string;
  editor: string;
  ambiguousIdentity?: boolean;
  sensitiveContent?: boolean;
  notes: readonly {
    reference: string;
    fact: string;
    withdrawn?: boolean;
    conflict?: boolean;
  }[];
  sentences: readonly { text: string; notes: readonly number[] }[];
};

export function decideIntroduction(
  draft: Introduction,
  createdAt = Date.UTC(2026, 11, 31),
) {
  const { workId } = draft;
  const policy = DESCRIPTION_POLICY_VERSION;
  const digest = hashCanonicalJson({ draft, policy });
  const parents = draft.notes.map(
    ({ reference, fact, withdrawn, conflict }) => ({
      id: hashCanonicalJson({ workId, reference, fact }),
      workId,
      entityType: "work",
      entityId: workId,
      fieldKey: "work.description",
      value: fact,
      sourceText: fact,
      eligible: !withdrawn && Boolean(reference.trim() && fact.trim()),
      unresolvedConflict: Boolean(conflict),
    }),
  );
  const text = draft.sentences.map((row) => row.text).join(" ");
  const validation = validateDescriptionCandidate({
    parents,
    candidate: {
      workId,
      text,
      createdAt,
      descriptionClass: "repository_manuscript",
      editorial: {
        editorRef: draft.editor,
        reason: "Original model-assisted introduction for the spotlight pilot",
        revision: draft.revision,
      },
      sourceRecordId: digest,
      sourceRevision: draft.revision,
      sourcePolicyVersion: "bukie-editorial-2026-07-28",
      descriptionPolicyVersion: policy,
      claims: draft.sentences.map((row) => ({
        text: row.text,
        parentObservationIds: row.notes.map((i) => parents[i]?.id ?? ""),
      })),
      ambiguousIdentity: draft.ambiguousIdentity,
      sensitiveContent: draft.sensitiveContent,
      comparisonTexts: [],
    },
  });
  const decision = {
    policy,
    digest,
    actor: "system:description-gates",
    ...validation,
  };
  if (validation.rejectionCodes.length)
    return { ...decision, state: "rejected" as const };
  if (validation.requiresHumanReview)
    return { ...decision, state: "review_required" as const };
  return { ...decision, state: "eligible" as const, text };
}
