// Fungsi murni untuk keputusan petugas.
import { MANUAL_REVIEW, type Destination, type Suggestion } from './types';

export type DecisionKind = 'diterima' | 'dikoreksi' | 'ditetapkan';

export interface Decision {
  ticketId: string;
  suggested: Destination;
  final: Destination;
  kind: DecisionKind;
  reason: string;
  /** Skor saran awal, disalin agar riwayat dapat ditelusuri. */
  ranks: Suggestion['ranks'];
  confirmedAt: number;
  /** Durasi sesi demo: pembukaan tiket hingga konfirmasi (ms). Null bila tidak diketahui. */
  durationMs: number | null;
}

export function requiresReason(suggested: Destination, final: Destination): boolean {
  return suggested !== final;
}

export function decisionKind(suggested: Destination, final: Destination): DecisionKind {
  if (suggested === final) return 'diterima';
  // Saran tinjauan manual yang diarahkan petugas ke antrean bukan koreksi model.
  return suggested === MANUAL_REVIEW ? 'ditetapkan' : 'dikoreksi';
}

export type DecisionResult =
  | { ok: true; decision: Decision }
  | { ok: false; error: 'sudah-diputuskan' | 'alasan-kosong' | 'saran-tidak-ada' };

export interface DecideInput {
  ticketId: string;
  suggestion: Suggestion | null;
  final: Destination;
  reason: string;
  openedAt: number | null;
  now: number;
  alreadyDecided: boolean;
}

export function decide(input: DecideInput): DecisionResult {
  if (input.alreadyDecided) return { ok: false, error: 'sudah-diputuskan' };
  if (!input.suggestion) return { ok: false, error: 'saran-tidak-ada' };
  const suggested = input.suggestion.label;
  const reason = input.reason.trim();
  if (requiresReason(suggested, input.final) && !reason) return { ok: false, error: 'alasan-kosong' };
  return {
    ok: true,
    decision: {
      ticketId: input.ticketId,
      suggested,
      final: input.final,
      kind: decisionKind(suggested, input.final),
      reason,
      ranks: input.suggestion.ranks,
      confirmedAt: input.now,
      durationMs: input.openedAt == null ? null : Math.max(0, input.now - input.openedAt),
    },
  };
}

export interface SessionStats {
  confirmed: number;
  corrected: number;
  manualSuggested: number;
  manualShare: number | null;
  meanDurationMs: number | null;
}

/** Statistik sesi aktif. Tidak pernah membagi dengan nol. */
export function sessionStats(decisions: Decision[]): SessionStats {
  const confirmed = decisions.length;
  const durations = decisions.map((d) => d.durationMs).filter((x): x is number => x != null);
  const manualSuggested = decisions.filter((d) => d.suggested === MANUAL_REVIEW).length;
  return {
    confirmed,
    corrected: decisions.filter((d) => d.kind === 'dikoreksi').length,
    manualSuggested,
    manualShare: confirmed ? manualSuggested / confirmed : null,
    meanDurationMs: durations.length ? durations.reduce((s, x) => s + x, 0) / durations.length : null,
  };
}
