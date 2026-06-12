/**
 * On-device fuzzy product matching.
 *
 * OCR output and human typing produce noisy names ("LAIT 2% 4L", "lait 2%",
 * "Lait Natrel 2 %"). We match against the existing catalog with a
 * Sørensen–Dice coefficient over character bigrams of the normalized name —
 * cheap (no quadratic DP like Levenshtein), order-tolerant, and good at
 * partial-word OCR noise.
 */

/** Lowercase, strip accents, collapse punctuation/whitespace. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9% ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function bigrams(s: string): Map<string, number> {
  const grams = new Map<string, number>();
  const compact = s.replace(/ /g, '');
  for (let i = 0; i < compact.length - 1; i++) {
    const g = compact.slice(i, i + 2);
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
  return grams;
}

/** Sørensen–Dice similarity between two strings, in [0, 1]. */
export function similarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const ga = bigrams(na);
  const gb = bigrams(nb);
  let overlap = 0;
  let totalA = 0;
  let totalB = 0;
  for (const n of ga.values()) totalA += n;
  for (const n of gb.values()) totalB += n;
  if (totalA === 0 || totalB === 0) return 0;
  for (const [g, n] of ga) {
    const m = gb.get(g);
    if (m) overlap += Math.min(n, m);
  }
  return (2 * overlap) / (totalA + totalB);
}

export interface MatchCandidate {
  id: number;
  name: string;
}

export interface MatchResult {
  id: number;
  name: string;
  score: number;
}

/**
 * Minimum similarity for an automatic suggestion. Below this we treat the
 * item as a new product. 0.55 was chosen empirically: bigram Dice scores for
 * true matches with OCR noise usually land in 0.6–0.9, while unrelated
 * grocery items rarely exceed 0.45.
 */
export const MATCH_THRESHOLD = 0.55;

/** Best match above threshold, or null if the item looks new. */
export function findBestMatch(
  name: string,
  candidates: MatchCandidate[],
  threshold: number = MATCH_THRESHOLD,
): MatchResult | null {
  let best: MatchResult | null = null;
  for (const c of candidates) {
    const score = similarity(name, c.name);
    if (score >= threshold && (best === null || score > best.score)) {
      best = { id: c.id, name: c.name, score };
    }
  }
  return best;
}
