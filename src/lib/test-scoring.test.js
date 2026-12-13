import { describe, expect, test, mock } from "bun:test";
import { testSubmissionSchema } from "./test-scoring.schema";
import { WORDS } from "./words";

let inserted;
mock.module("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ insert: (row) => {
    inserted = row;
    return { select: () => ({ single: async () => ({ data: { id: "attempt-1", created_at: "2026-10-24T19:22:00Z" }, error: null }) }) };
  } }) },
}));
const { scoreTestSubmission } = await import("./test-scoring.server");

describe("saved test submission", () => {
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