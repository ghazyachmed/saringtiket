// Mesin TF-IDF lokal. Logika identik dengan fungsi classify() pada prototipe
// SaringTiket.html; tes regresi membandingkan keduanya secara langsung.
import {
  MANUAL_REVIEW,
  type ClassScore,
  type DecisionProvider,
  type Queue,
  type RuleHit,
  type Suggestion,
} from './types';
import { TRAINING } from './training';

export type Vector = Map<string, number>;

export const THRESHOLDS = {
  minKnownTokens: 2,
  minTop: 0.27,
  minGap: 0.14,
  overlapTop: 0.28,
  overlapSecond: 0.18,
} as const;

/** Huruf kecil, lalu ambil token dengan pola [a-z0-9]+. */
export function tokenize(text: string): string[] {
  return text.toLocaleLowerCase('id').match(/[a-z0-9]+/g) ?? [];
}

export function normalize(v: Vector): Vector {
  const len = Math.hypot(...v.values()) || 1;
  for (const [w, n] of v) v.set(w, n / len);
  return v;
}

export interface Model {
  df: Map<string, number>;
  n: number;
  centers: Array<[Queue, Vector]>;
}

/** Bobot = frekuensi × (1 + ln((N + 1)/(df + 1))), lalu normalisasi L2. */
export function vectorize(text: string, model: Pick<Model, 'df' | 'n'>): Vector {
  const v: Vector = new Map();
  for (const w of tokenize(text)) if (model.df.has(w)) v.set(w, (v.get(w) ?? 0) + 1);
  for (const [w, f] of v) v.set(w, f * (1 + Math.log((model.n + 1) / (model.df.get(w)! + 1))));
  return normalize(v);
}

export function buildModel(training: Record<Queue, string[]> = TRAINING): Model {
  const docs = Object.values(training).flat();
  const df = new Map<string, number>();
  for (const line of docs) for (const w of new Set(tokenize(line))) df.set(w, (df.get(w) ?? 0) + 1);
  const base = { df, n: docs.length };
  const centers = (Object.entries(training) as Array<[Queue, string[]]>).map(([label, lines]) => {
    const c: Vector = new Map();
    for (const line of lines) for (const [w, x] of vectorize(line, base)) c.set(w, (c.get(w) ?? 0) + x);
    return [label, normalize(c)] as [Queue, Vector];
  });
  return { ...base, centers };
}

export function cosine(a: Vector, b: Vector): number {
  let s = 0;
  for (const [w, x] of a) s += x * (b.get(w) ?? 0);
  return s;
}

export function score(text: string, model: Model): { ranks: ClassScore[]; known: string[] } {
  const v = vectorize(text, model);
  const ranks = model.centers
    .map(([label, c]) => ({ label, score: cosine(v, c) }))
    .sort((a, b) => b.score - a.score);
  return { ranks, known: [...v.keys()] };
}

/** Angka tampilan: dua desimal dengan koma. Keputusan tetap memakai presisi penuh. */
export const fmt = (x: number) => x.toFixed(2).replace('.', ',');

/** Evaluasi empat aturan tinjauan manual. Fungsi murni. */
export function evaluateRules(ranks: ClassScore[], knownCount: number): RuleHit[] {
  const [a, b] = ranks;
  const hits: RuleHit[] = [];
  const t = THRESHOLDS;
  if (knownCount < t.minKnownTokens) {
    hits.push({
      id: 'few-tokens',
      message:
        knownCount === 0
          ? 'Tidak ada kata yang dikenali.'
          : 'Hanya satu kata yang dikenali.',
    });
  }
  if (a.score < t.minTop) {
    hits.push({
      id: 'low-top',
      message: `Skor teratas ${fmt(a.score)}, di bawah ${fmt(t.minTop)}.`,
    });
  }
  if (a.score - b.score < t.minGap) {
    hits.push({
      id: 'small-gap',
      message: `Selisih dua teratas ${fmt(a.score - b.score)}, di bawah ${fmt(t.minGap)}.`,
    });
  }
  if (a.score > t.overlapTop && b.score > t.overlapSecond) {
    hits.push({
      id: 'overlap',
      message: `Sinyal ${shortName(a.label)} dan ${shortName(b.label)} bertumpuk (${fmt(a.score)} > ${fmt(t.overlapTop)}, ${fmt(b.score)} > ${fmt(t.overlapSecond)}).`,
    });
  }
  return hits;
}

export function shortName(q: Queue): string {
  return q === 'Pemeriksaan dugaan penipuan' ? 'dugaan penipuan' : q === 'Bantuan jaringan' ? 'jaringan' : 'penagihan';
}

export function classify(text: string, model: Model): Suggestion {
  const { ranks, known } = score(text, model);
  const rules = evaluateRules(ranks, known.length);
  const [a, b] = ranks;
  const gap = a.score - b.score;
  const label = rules.length ? MANUAL_REVIEW : a.label;
  const reasons = rules.length
    ? rules.map((r) => r.message)
    : [
        `Paling mirip contoh ${a.label}.`,
        `Unggul ${fmt(gap)} dari ${b.label}.`,
      ];
  return {
    label,
    scoreKind: 'skor kemiripan',
    ranks,
    reasons,
    rules,
    knownTokens: known,
    gap,
    provider: 'tfidf-lokal',
  };
}

export function createTfidfProvider(training: Record<Queue, string[]> = TRAINING): DecisionProvider {
  const model = buildModel(training);
  return {
    id: 'tfidf-lokal',
    name: 'TF-IDF di peramban',
    suggest: (text) => classify(text, model),
  };
}
