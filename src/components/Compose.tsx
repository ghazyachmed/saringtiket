import { useId, useState } from 'react';
import type { DecisionProvider, Destination, Suggestion } from '../engine/types';
import { DecisionForm } from './DecisionForm';
import { SuggestionPanel } from './SuggestionPanel';
import { IconAlert, IconCircleCheck } from './Icons';

interface Props {
  provider: DecisionProvider;
  onConfirm: (text: string, suggestion: Suggestion, analyzedAt: number, final: Destination, reason: string) => string | null;
  lastCreatedId: string | null;
}

export function Compose({ provider, onConfirm, lastCreatedId }: Props) {
  const id = useId();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [analyzedAt, setAnalyzedAt] = useState(0);
  const [stale, setStale] = useState(false);
  const [round, setRound] = useState(0);

  function analyze(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) {
      setError('Teks aduan masih kosong.');
      setSuggestion(null);
      document.getElementById(`${id}-text`)?.focus();
      return;
    }
    setError(null);
    setStale(false);
    setSuggestion(provider.suggest(text.trim()));
    setAnalyzedAt(Date.now());
    setRound((r) => r + 1);
  }

  function change(v: string) {
    setText(v);
    if (error) setError(null);
    if (suggestion) {
      // Teks berubah → batalkan saran lama sebelum konfirmasi.
      setSuggestion(null);
      setStale(true);
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Aduan baru</h1>
      <p className="page-lead">
        Teks sintetis saja. Diproses di peramban, tidak dikirim keluar.
      </p>

      {lastCreatedId && !text && (
        <p className="notice notice-ok" role="status">
          <IconCircleCheck size={16} style={{ flex: 'none', marginTop: 2 }} />
          <span>
            <a href={`#/tiket/${lastCreatedId}`}>{lastCreatedId}</a> tersimpan ke <a href="#/riwayat">riwayat</a>.
          </span>
        </p>
      )}

      <div className="compose" style={{ marginTop: 16 }}>
        <div>
          <form onSubmit={analyze} noValidate>
            <label className="field-label" htmlFor={`${id}-text`} style={{ color: 'var(--color-foreground)', fontSize: 15 }}>
              Teks aduan pelanggan
            </label>
            <textarea
              id={`${id}-text`}
              className="textarea"
              style={{ minHeight: 160, fontSize: 17 }}
              value={text}
              maxLength={1200}
              aria-invalid={!!error}
              aria-describedby={`${id}-help${error ? ` ${id}-err` : ''}`}
              onChange={(e) => change(e.target.value)}
            />
            <p className="field-help" id={`${id}-help`}>
              <span className="num">{text.length}</span>/1.200 karakter
            </p>
            {error && (
              <p className="field-error" id={`${id}-err`} role="alert">
                <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
                {error}
              </p>
            )}
            <div className="decision-actions">
              <button type="submit" className="btn">
                Analisis aduan
              </button>
            </div>
          </form>
          {stale && (
            <p className="notice notice-warn" role="status">
              <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
              Teks berubah, saran lama dibatalkan. Analisis ulang.
            </p>
          )}
        </div>

        <div>
          {suggestion ? (
            <>
              <SuggestionPanel s={suggestion} />
              <div style={{ marginTop: 16 }}>
                <DecisionForm
                  key={round}
                  suggestion={suggestion}
                  onConfirm={(final, reason) => {
                    const err = onConfirm(text.trim(), suggestion, analyzedAt, final, reason);
                    if (!err) {
                      setText('');
                      setSuggestion(null);
                      setStale(false);
                    }
                    return err;
                  }}
                />
              </div>
            </>
          ) : (
            <div className="panel">
              <h2 className="section-label">Saran model</h2>
              <p style={{ color: 'var(--color-muted-foreground)' }}>
                {stale ? 'Analisis ulang untuk saran baru.' : 'Muncul setelah analisis.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
