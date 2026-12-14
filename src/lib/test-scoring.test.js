import { describe, expect, test, mock } from "bun:test";
import { testSubmissionSchema } from "./test-scoring.schema";
import { WORDS } from "./words";

let inserted;
let stored;
let insertError;
let writes = 0;
mock.module("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({
    select: () => ({ eq: (_key, value) => ({ eq: (_ownerKey, owner) => ({ maybeSingle: async () => ({ data: stored?.id === value && stored?.user_id === owner ? stored : null, error: null }) }) }) }),
    insert: (row) => {
    writes++;
    inserted = row;
    return { select: () => ({ single: async () => {
      if (row.id) stored = { ...row, created_at: "2026-10-24T19:22:00Z" };
      return { data: insertError ? null : { id: row.id ?? "attempt-1", created_at: "2026-10-24T19:22:00Z" }, error: insertError };
    } }) };
  } }) },
}));
const { scoreTestSubmission } = await import("./test-scoring.server");

describe("saved test submission", () => {
  test("retrying the same saved submission returns its original answers without another insert", async () => {
    stored = null;
    const input = testSubmissionSchema.parse({ submissionId: "00000000-0000-4000-8000-000000000001", answers: [{ wordId: 1, english: "Benefit", sentence: "Reading every day is a big benefit." }], durationSec: 10 });
    const before = writes;
    const first = await scoreTestSubmission("verified-user", input);
    const retry = await scoreTestSubmission("verified-user", { ...input, answers: [{ wordId: 1, english: "changed", sentence: "changed" }] });
    expect(writes - before).toBe(1);
    expect(retry.attemptId).toBe(first.attemptId);
    expect(retry.createdAt).toBe(first.createdAt);
    expect(retry.results[0]?.sentence).toBe("Reading every day is a big benefit.");
    expect(retry.score).toBe(2);
    stored = null;
  });
  test("a concurrent duplicate insert reads the committed submission", async () => {
    stored = null;
    insertError = { code: "23505" };
    try {
      const result = await scoreTestSubmission("verified-user", testSubmissionSchema.parse({ submissionId: "00000000-0000-4000-8000-000000000002", answers: [{ wordId: 1, english: "Benefit", sentence: "Reading every day is a big benefit." }], durationSec: 10 }));
      expect(result.attemptId).toBe("00000000-0000-4000-8000-000000000002");
      expect(result.score).toBe(2);
    } finally { stored = null; insertError = null; }
  });
  test("answer limits accept exactly the maximum and reject excess typing", () => {
    const input = { answers: [{ wordId: 1, english: "a".repeat(100), sentence: "a".repeat(500) }], durationSec: 10 };
    expect(testSubmissionSchema.safeParse(input).success).toBe(true);
    expect(testSubmissionSchema.safeParse({ ...input, answers: [{ ...input.answers[0], sentence: "a".repeat(501) }] }).success).toBe(false);
  });
  test("all 30 Level 2 model answers earn both spelling and grammar points", async () => {
    const result = await scoreTestSubmission("verified-user", testSubmissionSchema.parse({
      answers: WORDS.map(w => ({ wordId: w.id, english: w.word, sentence: w.example })),
      durationSec: 600,
    }));
    expect(result.score).toBe(60);
    expect(result.maxScore).toBe(60);
    expect(result.results.every(r => r.grammarStars === 5 && r.spellingCorrect && r.points === 2)).toBe(true);
  });
  test("Level 2 spelling typos and sentences below 5 stars earn no corresponding point", async () => {
    const result = await scoreTestSubmission("verified-user", testSubmissionSchema.parse({
      answers: [{ wordId: 1, english: "Benifit", sentence: "benefit" }],
      durationSec: 10,
    }));
    expect(result.results[0]?.spellingCorrect).toBe(false);
    expect(result.results[0]?.grammarStars).toBeLessThan(5);
    expect(result.score).toBe(0);
  });
  test("ignores a caller-supplied alternate owner and persists the verified owner", async () => {
    const input = testSubmissionSchema.parse({ answers: [{ wordId: 1, english: "Benefit", sentence: "Reading every day is a big benefit." }], durationSec: 10, user_id: "other-user" });
    await scoreTestSubmission("verified-user", input);
    expect(inserted?.user_id).toBe("verified-user");
    expect(input).not.toHaveProperty("user_id");
  });
  test("returns the stored submission timestamp and written answers", async () => {
    const result = await scoreTestSubmission("verified-user", testSubmissionSchema.parse({ answers: [{ wordId: 1, english: "Benefit", sentence: "Reading every day is a big benefit." }], durationSec: 10 }));
    expect(result.createdAt).toBe("2026-10-24T19:22:00Z");
    expect(result.results[0]?.sentence).toBe("Reading every day is a big benefit.");
    expect(inserted?.details).toEqual(expect.arrayContaining([expect.objectContaining({ english: "Benefit", sentence: "Reading every day is a big benefit." })]));
  });
});