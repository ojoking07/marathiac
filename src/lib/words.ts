import words from "@/data/words.json";
import level1Words from "@/data/words-level1.json";

export type Grammar = "Noun" | "Verb" | "Adjective" | "Adverb";

export interface WordEntry {
  id: number;
  word: string;
  pronunciation: string;
  marathi: string;
  meaning: string;
  grammar: Grammar;
  example: string;
  image?: string;
}

// Word pictures live on Lovable's asset CDN, which is only mounted on Lovable
// hosting. Use the stable absolute origin so the pictures also load when the
// site is served from another host (e.g. Vercel).
const ASSET_ORIGIN = "https://project--3121f0d0-ac4b-4bd3-a1db-4a608fef3a0f.lovable.app";

function absoluteImage(src?: string): string | undefined {
  if (!src) return undefined;
  return src.startsWith("/__l5e/") ? `${ASSET_ORIGIN}${src}` : src;
}

export const WORDS: WordEntry[] = (words as WordEntry[]).map(w => ({
  ...w,
  image: absoluteImage(w.image),
}));

/** The word list students are working on right now (Level 2). */
export const CURRENT_LEVEL = 2;

/**
 * The archived Level 1 list. Saved Level 1 work is never deleted, and this
 * lets the teacher review still compare a student's old meanings against the
 * words they were written for.
 */
export const LEVEL1_WORDS: WordEntry[] = level1Words as WordEntry[];

/** Official entry for a saved meaning, looking in the current list first. */
export function officialWordFor(wordId: number, level: number): WordEntry | undefined {
  const list = level === CURRENT_LEVEL ? WORDS : LEVEL1_WORDS;
  return list.find(w => w.id === wordId);
}

export const GRAMMAR_STYLES: Record<Grammar, { chip: string; ring: string; label: string; emoji: string }> = {
  Noun:      { chip: "bg-ocean text-ocean-foreground",       ring: "ring-ocean/30",   label: "Noun",      emoji: "🧱" },
  Verb:      { chip: "bg-coral text-coral-foreground",       ring: "ring-coral/30",   label: "Verb",      emoji: "⚡" },
  Adjective: { chip: "bg-sun text-sun-foreground",           ring: "ring-sun/30",     label: "Adjective", emoji: "🎨" },
  Adverb:    { chip: "bg-leaf text-leaf-foreground",         ring: "ring-leaf/30",    label: "Adverb",    emoji: "🌿" },
};

export function findWord(idOrWord: string | number): WordEntry | undefined {
  const s = String(idOrWord).toLowerCase();
  return WORDS.find(w => String(w.id) === s || w.word.toLowerCase() === s);
}

/** Saved sentences retain their word names, so resolve archives by name, not reused IDs. */
export function savedWordInfo(name: string): { word: WordEntry; level: number } | undefined {
  const normalized = name.toLowerCase();
  const current = WORDS.find(w => w.word.toLowerCase() === normalized);
  if (current) return { word: current, level: CURRENT_LEVEL };
  const archived = LEVEL1_WORDS.find(w => w.word.toLowerCase() === normalized);
  return archived ? { word: archived, level: 1 } : undefined;
}
