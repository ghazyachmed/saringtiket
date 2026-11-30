import { MANUAL_REVIEW, type Destination } from '../engine/types';
import type { DecisionKind } from '../engine/decision';
import { IconAlert } from './Icons';

export const clock = (t: number) =>
  new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export const hhmm = (t: number) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export function duration(ms: number | null): string {
  if (ms == null) return '—';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} dtk`;
  return `${Math.floor(s / 60)} mnt ${String(s % 60).padStart(2, '0')} dtk`;
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Nama tujuan; tinjauan manual selalu memakai teks amber dan ikon berlabel. */
export function Dest({ value, strong }: { value: Destination; strong?: boolean }) {
  if (value === MANUAL_REVIEW) {
    return (
      <span className="manual" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <IconAlert size={14} />
        {value}
      </span>
    );
  }
  return strong ? <strong>{value}</strong> : <span>{value}</span>;
}

export const KIND_LABEL: Record<DecisionKind, string> = {
  diterima: 'Saran diterima',
  dikoreksi: 'Koreksi petugas',
  ditetapkan: 'Ditetapkan dari tinjauan manual',
};
export const KIND_CLASS: Record<DecisionKind, string> = {
  diterima: 'tag tag-ok',
  dikoreksi: 'tag tag-fix',
  ditetapkan: 'tag tag-set',
};
