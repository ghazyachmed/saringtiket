// Batas kode penyedia keputusan. Penyedia lain (mis. Kev melalui server internal)
// cukup mengimplementasikan DecisionProvider dan mengembalikan Suggestion yang sama.

export const QUEUES = [
  'Pemeriksaan dugaan penipuan',
  'Bantuan jaringan',
  'Layanan penagihan',
] as const;

export type Queue = (typeof QUEUES)[number];
export const MANUAL_REVIEW = 'Tinjauan manual' as const;
export type Destination = Queue | typeof MANUAL_REVIEW;
export const DESTINATIONS: readonly Destination[] = [...QUEUES, MANUAL_REVIEW];

export interface ClassScore {
  label: Queue;
  /** Nilai presisi penuh. Bulatkan hanya saat ditampilkan. */
  score: number;
}

export type RuleId = 'few-tokens' | 'low-top' | 'small-gap' | 'overlap';

export interface RuleHit {
  id: RuleId;
  /** Penjelasan dalam Bahasa Indonesia untuk petugas. */
  message: string;
}

export interface Suggestion {
  label: Destination;
  scoreKind: 'skor kemiripan';
  /** Diurutkan dari skor tertinggi. */
  ranks: ClassScore[];
  /** Alasan yang ditampilkan kepada petugas. */
  reasons: string[];
  /** Aturan tinjauan manual yang terpicu (kosong bila saran berupa antrean). */
  rules: RuleHit[];
  /** Token unik yang dikenali dari kosakata latih. */
  knownTokens: string[];
  /** Selisih skor teratas dan kedua (presisi penuh). */
  gap: number;
  provider: string;
}

export interface DecisionProvider {
  id: string;
  name: string;
  suggest(text: string): Suggestion;
}
