import { useEffect, useId, useRef, useState } from 'react';
import { DESTINATIONS, MANUAL_REVIEW, type Destination, type Suggestion } from '../engine/types';
import { requiresReason, type Decision } from '../engine/decision';
import { Dest, KIND_CLASS, KIND_LABEL, clock, duration } from './format';
import { IconAlert, IconArrowRight, IconCircleCheck } from './Icons';

interface Props {
  suggestion: Suggestion | null;
  /** Mengembalikan pesan galat bila keputusan ditolak. */
  onConfirm: (final: Destination, reason: string) => string | null;
  disabledReason?: string;
}

export function DecisionForm({ suggestion, onConfirm, disabledReason }: Props) {
  const [final, setFinal] = useState<Destination>(suggestion?.label ?? MANUAL_REVIEW);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const needsReason = suggestion ? requiresReason(suggestion.label, final) : false;
  const blocked = !suggestion || !!disabledReason;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || blocked) return;
    if (needsReason && !reason.trim()) {
      setError('Isi alasan: tujuan berbeda dari saran.');
      reasonRef.current?.focus();
      return;
    }
    setBusy(true);
    const err = onConfirm(final, reason);
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <form className="panel decision" onSubmit={submit} aria-labelledby={`${id}-t`} noValidate>
      <h2 className="section-label" id={`${id}-t`}>
        Keputusan petugas
      </h2>
      <fieldset disabled={blocked}>
        <legend>Kirim ke</legend>
        <div className="choices">
        {DESTINATIONS.map((d) => (
          <label key={d} className="choice">
            <input
              type="radio"
              name={`${id}-dest`}
              value={d}
              checked={final === d}
              onChange={() => {
                setFinal(d);
                setError(null);
              }}
            />
            <span className="choice-text">
              <Dest value={d} />
            </span>
            {suggestion?.label === d && <span className="choice-tag">Saran</span>}
          </label>
        ))}
        </div>
      </fieldset>

      {needsReason && (
        <div className="reason-field">
          <label className="field-label" htmlFor={`${id}-r`} style={{ color: 'var(--color-foreground)' }}>
            {suggestion?.label === MANUAL_REVIEW ? 'Alasan penetapan (wajib)' : 'Alasan koreksi (wajib)'}
          </label>
          <textarea
            id={`${id}-r`}
            ref={reasonRef}
            className="textarea"
            value={reason}
            maxLength={280}
            aria-invalid={!!error}
            aria-describedby={`${id}-h${error ? ` ${id}-e` : ''}`}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
          />
          <p className="field-help" id={`${id}-h`}>
            Contoh: “Tanya tagihan, bukan gangguan.”
          </p>
        </div>
      )}

      {error && (
        <p className="field-error" id={`${id}-e`} role="alert">
          <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
          {error}
        </p>
      )}
      {disabledReason && (
        <p className="field-help" role="note">
          {disabledReason}
        </p>
      )}

      <div className="decision-actions">
        <button type="submit" className="btn btn-primary" disabled={blocked || busy} aria-describedby={`${id}-n`}>
          Konfirmasi tujuan
        </button>
      </div>
      <p className="provider-note" id={`${id}-n`}>
        Keputusan akhir ada di petugas.
      </p>
    </form>
  );
}

export function DecisionSummary({
  decision,
  onNext,
  nextLabel,
}: {
  decision: Decision;
  onNext?: () => void;
  nextLabel?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Pindahkan fokus agar pengguna keyboard tahu keputusan tersimpan.
    if (Date.now() - decision.confirmedAt < 1500) ref.current?.focus();
  }, [decision.confirmedAt]);

  return (
    <section className="panel done-box" aria-labelledby="done-title">
      <h2 id="done-title" ref={ref} tabIndex={-1}>
        <IconCircleCheck size={20} /> Dikirim ke <Dest value={decision.final} />
      </h2>
      <p className="done-meta">
        <span className={KIND_CLASS[decision.kind]}>{KIND_LABEL[decision.kind]}</span>
        <span className="num">{clock(decision.confirmedAt)}</span>
        <span className="num" title="Durasi sesi demo: buka tiket sampai konfirmasi">
          {duration(decision.durationMs)}
        </span>
      </p>
      {decision.kind !== 'diterima' && (
        <p className="done-detail">
          Saran awal: <Dest value={decision.suggested} />
          {decision.reason && <> · “{decision.reason}”</>}
        </p>
      )}
      {onNext && (
        <div className="decision-actions">
          <button type="button" className="btn" onClick={onNext}>
            {nextLabel ?? 'Aduan berikutnya'}
            <IconArrowRight className="nudge" />
          </button>
        </div>
      )}
    </section>
  );
}
