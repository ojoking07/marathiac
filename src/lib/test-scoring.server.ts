import { WORDS } from "@/lib/words";
import { checkGrammar, checkSpelling } from "@/lib/grammar";
import type { ScoredAnswer, testSubmissionSchema } from "@/lib/test-scoring.schema";
import type { z } from "zod";

type Submission = z.infer<typeof testSubmissionSchema>;

export async function scoreTestSubmission(userId: string, data: Submission) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // A retry of a lost response must return the original write, not create another test.
  const readSavedSubmission = async () => {
    if (!data.submissionId) return null;
    const { data: saved, error } = await supabaseAdmin.from("test_attempts")
      .select("id, created_at, score, max_score, details")
      .eq("id", data.submissionId).eq("user_id", userId).maybeSingle();
    if (error) throw new Error("Could not check your saved test. Please retry submitting.");
    if (!saved) return null;
    const details = saved.details as unknown as Array<{
      word: string; english: string; sentence: string; spelling_correct: boolean;
      grammar_stars: number; issues: string[]; points: number;
    }>;
    const results: ScoredAnswer[] = details.flatMap(d => {
      const word = WORDS.find(w => w.word === d.word);
      return word ? [{ wordId: word.id, word: word.word, pronunciation: word.pronunciation,
        english: d.english, sentence: d.sentence, spellingCorrect: d.spelling_correct,
        grammarStars: d.grammar_stars, grammarIssues: d.issues, points: d.points }] : [];
    });
    return { score: saved.score, maxScore: saved.max_score, results, attemptId: saved.id, createdAt: saved.created_at };
  };
  const previous = await readSavedSubmission();
  if (previous) return previous;
  const results: ScoredAnswer[] = [];

  for (const a of data.answers) {
    const word = WORDS.find(w => w.id === a.wordId);
    if (!word) continue;
    const english = a.english.trim();
    const sentence = a.sentence.trim();
    const spell = checkSpelling(english, word.word);
    const gram = sentence
      ? checkGrammar(sentence, word.word)
      : { stars: 0, issues: [] as { message: string }[] };
    const points = (spell.correct ? 1 : 0) + (gram.stars === 5 ? 1 : 0);
    results.push({
      wordId: word.id,
      word: word.word,
      pronunciation: word.pronunciation,
      english,
      sentence,
      spellingCorrect: spell.correct,
      ...(spell.hint ? { spellingHint: spell.hint } : {}),
      grammarStars: gram.stars,
      grammarIssues: gram.issues.map(i => i.message),
      points,
    });
  }

  const score = results.reduce((s, r) => s + r.points, 0);
  const maxScore = results.length * 2;

  const { data: saved, error } = await supabaseAdmin.from("test_attempts").insert({
    ...(data.submissionId ? { id: data.submissionId } : {}),
    user_id: userId,
    score,
    max_score: maxScore,
    details: results.map(r => ({
      word: r.word,
      pronunciation: r.pronunciation,
      english: r.english,
      sentence: r.sentence,
      spelling_correct: r.spellingCorrect,
      grammar_stars: r.grammarStars,
      points: r.points,
      issues: r.grammarIssues,
    })),
    integrity: { violations: data.violations, duration_used: data.durationSec },
    duration_sec: data.durationSec,
  }).select("id, created_at").single();
  if (error) {
    if (error.code === "23505") {
      const committed = await readSavedSubmission();
      if (committed) return committed;
    }
    console.error("test_attempts insert failed", error);
    throw new Error("Could not save your test attempt.");
  }

  if (!saved) throw new Error("Could not confirm your saved test attempt.");
  return { score, maxScore, results, attemptId: saved.id, createdAt: saved.created_at };
}
