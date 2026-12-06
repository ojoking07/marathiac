import { describe, expect, test } from "bun:test";
import { WORDS, GRAMMAR_STYLES } from "./words";
import { checkGrammar } from "./grammar";

const DEVANAGARI = /[\u0900-\u097F]/;
const GRAMMAR_KINDS = ["Noun", "Verb", "Adjective", "Adverb"];

// The site now teaches the Level 2 list, so the Level 1 words must be gone and
// every entry must carry the Marathi-script pronunciation the teacher asked for.
describe("Level 2 word list", () => {
  test("holds exactly the 30 Level 2 words", () => {
    expect(WORDS.length).toBe(30);
    const words = WORDS.map(w => w.word);
    for (const w of [
      "Benefit", "Effort", "Habit", "Attempt", "Famous", "Communicate", "Challenge",
      "Confident", "Improve", "Opportunity", "Appear", "Arrange", "Fearful", "Encourage",
      "Independent", "Belong", "Generous", "Eager", "Explore", "Ancient", "Evidence",
      "Decide", "Consider", "Investigate", "Observe", "Create", "Intelligent",
      "Imagination", "Describe", "Determine",
    ]) {
      expect(words).toContain(w);
    }
    for (const levelOne of ["Courage", "Knowledge", "Journey", "Adventure", "Tradition"]) {
      expect(words).not.toContain(levelOne);
    }
  });

  test("gives every word a unique id from 1 to 30", () => {
    expect(new Set(WORDS.map(w => w.id)).size).toBe(30);
    for (const w of WORDS) {
      expect(w.id).toBeGreaterThanOrEqual(1);
      expect(w.id).toBeLessThanOrEqual(30);
    }
  });

  test("shows pronunciation in Marathi script, never in English letters", () => {
    for (const w of WORDS) {
      expect(w.pronunciation.startsWith("/")).toBe(true);
      expect(w.pronunciation.endsWith("/")).toBe(true);
      expect(DEVANAGARI.test(w.pronunciation)).toBe(true);
    }
  });

  test("carries a Marathi meaning, a part of speech, an easy meaning and an example", () => {
    for (const w of WORDS) {
      expect(w.marathi.length).toBeGreaterThan(0);
      expect(DEVANAGARI.test(w.marathi)).toBe(true);
      expect(GRAMMAR_KINDS).toContain(w.grammar);
      expect(GRAMMAR_STYLES[w.grammar]).toBeDefined();
      expect(w.meaning.length).toBeGreaterThan(0);
      expect(w.example.length).toBeGreaterThan(0);
    }
  });

  // The example sentences are shown to children as models, so the site's own
  // checker must rate every one of them as perfect.
  test("shows example sentences that score a perfect 5 out of 5", () => {
    const failing = WORDS
      .map(w => ({ word: w.word, example: w.example, stars: checkGrammar(w.example, w.word).stars }))
      .filter(x => x.stars !== 5);
    expect(failing).toEqual([]);
  });
});
