import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildModel, classify, evaluateRules, tokenize, THRESHOLDS } from './tfidf';
import { decide, sessionStats, type Decision } from './decision';
import { MANUAL_REVIEW, type ClassScore, type Queue } from './types';
import { DEMO_TICKETS } from '../data/tickets';

const model = buildModel();

// --- Acuan regresi: jalankan classify() asli dari prototipe SaringTiket.html ---
type ProtoResult = { label: string; ranks: { label: string; score: number }[] };
function loadPrototype(): (s: string) => ProtoResult {
  const html = readFileSync(fileURLToPath(new URL('../../reference/SaringTiket.html', import.meta.url)), 'utf8');
  const script = html.split('<script>')[1].split('const el=')[0];
  return new Function(`${script}; return classify;`)() as (s: string) => ProtoResult;
}
const protoClassify = loadPrototype();

const REGRESSION_INPUTS = [
  ...DEMO_TICKETS.map((t) => t.text),
  'Wifi putus dan penagih palsu mengaku teknisi meminta transfer.',
  'Tolong cek masalah saya.',
  'otp',
  'xyz abc qwerty',
  'INTERNET LAMBAT modem MERAH',
  'minta faktur',
  'penipu penipu penipu minta otp otp',
];

describe('regresi terhadap prototipe', () => {
  it.each(REGRESSION_INPUTS)('label dan skor identik: %s', (text) => {
    const ours = classify(text, model);
    const proto = protoClassify(text);
    expect(ours.label).toBe(proto.label);
    expect(ours.ranks.map((r) => r.label)).toEqual(proto.ranks.map((r) => r.label));
    ours.ranks.forEach((r, i) => expect(r.score).toBe(proto.ranks[i].score));
  });
});

describe('kasus penerimaan wajib', () => {
  const s = classify('Wifi putus dan penagih palsu mengaku teknisi meminta transfer.', model);
  it('skor mendekati 0,47 / 0,19 / 0,06', () => {
    const by = Object.fromEntries(s.ranks.map((r) => [r.label, r.score]));
    expect(by['Pemeriksaan dugaan penipuan']).toBeCloseTo(0.47, 2);
    expect(by['Bantuan jaringan']).toBeCloseTo(0.19, 2);
    expect(by['Layanan penagihan']).toBeCloseTo(0.06, 2);
  });
  it('saran Tinjauan manual karena aturan keempat', () => {
    expect(s.label).toBe(MANUAL_REVIEW);
    expect(s.rules.map((r) => r.id)).toEqual(['overlap']);
    expect(s.reasons[0]).toMatch(/Sinyal dugaan penipuan dan jaringan bertumpuk/);
  });
});

describe('tokenisasi dan token tidak dikenal', () => {
  it('huruf kecil dan pola [a-z0-9]+', () => {
    expect(tokenize('Wifi-PUTUS, 3x!')).toEqual(['wifi', 'putus', '3x']);
  });
  it('tanpa token dikenal → tinjauan manual, skor nol, tidak NaN', () => {
    const s = classify('xyz abc qwerty', model);
    expect(s.label).toBe(MANUAL_REVIEW);
    expect(s.knownTokens).toEqual([]);
    s.ranks.forEach((r) => expect(r.score).toBe(0));
    expect(s.rules[0].message).toMatch(/Tidak ada kata/);
  });
  it('satu token dikenal → "Hanya satu kata yang dikenali"', () => {
    const s = classify('otp otp otp', model);
    expect(s.label).toBe(MANUAL_REVIEW);
    expect(s.rules[0].message).toBe('Hanya satu kata yang dikenali.');
  });
  it('tiket jelas diarahkan ke antrean', () => {
    expect(classify('Lampu modem merah dan wifi putus sejak pagi.', model).label).toBe('Bantuan jaringan');
  });
});

describe('batas aturan (presisi penuh)', () => {
  const r = (a: number, b: number, c = 0): ClassScore[] => [
    { label: 'Bantuan jaringan' as Queue, score: a },
    { label: 'Layanan penagihan' as Queue, score: b },
    { label: 'Pemeriksaan dugaan penipuan' as Queue, score: c },
  ];
  const ids = (ranks: ClassScore[], known = 3) => evaluateRules(ranks, known).map((h) => h.id);

  it('aturan 1: tepat dua token unik tidak memicu', () => {
    expect(ids(r(0.6, 0.1), THRESHOLDS.minKnownTokens)).toEqual([]);
    expect(ids(r(0.6, 0.1), 1)).toEqual(['few-tokens']);
  });
  it('aturan 2: A = 0,27 tidak memicu, sedikit di bawah memicu', () => {
    expect(ids(r(0.27, 0))).toEqual([]);
    expect(ids(r(0.26999, 0))).toEqual(['low-top']);
  });
  it('aturan 3: selisih memakai nilai mentah', () => {
    expect(ids(r(0.5, 0.36))).not.toContain('small-gap'); // 0.14000000000000001
    expect(ids(r(0.5, 0.3601))).toContain('small-gap');
  });
  it('aturan 3: skor 0,139999 tidak dibulatkan menjadi 0,14', () => {
    expect(ids(r(0.27 + 0.139999, 0.27))).toContain('small-gap');
  });
  it('aturan 4: A > 0,28 dan B > 0,18 harus keduanya ketat', () => {
    expect(ids(r(0.6, 0.18))).toEqual([]);
    expect(ids(r(0.28, 0.0))).toEqual([]);
    expect(ids(r(0.6, 0.1801))).toEqual(['overlap']);
  });
});

describe('keputusan petugas', () => {
  const sug = classify('Lampu modem merah dan wifi putus sejak pagi.', model);
  const base = { ticketId: 'ST-1', suggestion: sug, reason: '', openedAt: 1000, now: 4000, alreadyDecided: false };

  it('menerima saran tanpa alasan', () => {
    const r = decide({ ...base, final: 'Bantuan jaringan' });
    expect(r.ok && r.decision.kind).toBe('diterima');
    expect(r.ok && r.decision.durationMs).toBe(3000);
  });
  it('koreksi tanpa alasan ditolak; alasan spasi juga ditolak', () => {
    expect(decide({ ...base, final: 'Layanan penagihan' })).toEqual({ ok: false, error: 'alasan-kosong' });
    expect(decide({ ...base, final: 'Layanan penagihan', reason: '   ' })).toEqual({ ok: false, error: 'alasan-kosong' });
  });
  it('koreksi dengan alasan disimpan lengkap', () => {
    const r = decide({ ...base, final: 'Layanan penagihan', reason: '  pelanggan tanya tagihan ' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.decision).toMatchObject({ suggested: 'Bantuan jaringan', final: 'Layanan penagihan', kind: 'dikoreksi', reason: 'pelanggan tanya tagihan', confirmedAt: 4000 });
    }
  });
  it('konfirmasi ganda ditolak', () => {
    expect(decide({ ...base, final: 'Bantuan jaringan', alreadyDecided: true })).toEqual({ ok: false, error: 'sudah-diputuskan' });
  });
  it('saran lama yang dibatalkan tidak dapat dikonfirmasi', () => {
    expect(decide({ ...base, suggestion: null, final: 'Bantuan jaringan' })).toEqual({ ok: false, error: 'saran-tidak-ada' });
  });
  it('tinjauan manual yang dipertahankan = diterima; diarahkan ke antrean = ditetapkan', () => {
    const amb = classify('Wifi putus dan penagih palsu mengaku teknisi meminta transfer.', model);
    expect(decide({ ...base, suggestion: amb, final: MANUAL_REVIEW })).toMatchObject({ ok: true, decision: { kind: 'diterima' } });
    expect(decide({ ...base, suggestion: amb, final: 'Pemeriksaan dugaan penipuan', reason: 'ada permintaan transfer' })).toMatchObject({ ok: true, decision: { kind: 'ditetapkan' } });
  });
});

describe('statistik sesi', () => {
  it('tanpa tiket tidak membagi dengan nol', () => {
    expect(sessionStats([])).toEqual({ confirmed: 0, corrected: 0, manualSuggested: 0, manualShare: null, meanDurationMs: null });
  });
  it('menghitung rata-rata durasi dan porsi tinjauan manual', () => {
    const d = (suggested: Decision['suggested'], kind: Decision['kind'], durationMs: number | null) =>
      ({ suggested, kind, durationMs }) as Decision;
    const s = sessionStats([d(MANUAL_REVIEW, 'diterima', 2000), d('Bantuan jaringan', 'dikoreksi', 4000), d('Bantuan jaringan', 'diterima', null)]);
    expect(s).toEqual({ confirmed: 3, corrected: 1, manualSuggested: 1, manualShare: 1 / 3, meanDurationMs: 3000 });
  });
});
