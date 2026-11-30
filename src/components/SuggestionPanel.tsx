import { MANUAL_REVIEW, type Suggestion } from '../engine/types';
import { fmt, THRESHOLDS } from '../engine/tfidf';
import { IconAlert } from './Icons';

/** Ciri khas produk: perbandingan sinyal tiga kelas pada skala 0–1 yang sama. */
export function SignalComparison({ s }: { s: Suggestion }) {
  const overlap = s.rules.some((r) => r.id === 'overlap' || r.id === 'small-gap') && s.knownTokens.length >= 2;
  const hot = new Set(overlap ? [s.ranks[0].label, s.ranks[1].label] : [s.ranks[0].label]);
  const marker = THRESHOLDS.minTop * 100;
  return (
    <div className="signals" role="list" aria-label="Skor kemiripan per antrean">
      {s.ranks.map((r) => {
        const w = Math.max(0, Math.min(1, r.score)) * 100;
        return (
          <div role="listitem" key={r.label} className={`signal${hot.has(r.label) ? ' is-hot' : ''}`}>
            <span className="signal-label">{r.label}</span>
            <span className="signal-bar" aria-hidden="true">
              <span className="signal-fill" style={{ width: `${w}%` }} />
              <span className="signal-marker" style={{ left: `${marker}%` }} />
            </span>
            <span className="signal-score">
              <span className="sr-only">skor kemiripan </span>
              {fmt(r.score)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function GapRow({ s }: { s: Suggestion }) {
  const triggered = s.rules.some((r) => r.id === 'small-gap');
  return (
    <div className={`gap-row${triggered ? ' is-trigger' : ''}`}>
      <span>Selisih dua teratas</span>
      <span>
        <span className="num">{fmt(s.gap)}</span> {triggered ? '<' : '≥'} {fmt(THRESHOLDS.minGap)}
      </span>
    </div>
  );
}

/**
 * Yang selalu tampil: saran, batang sinyal, alasan singkat.
 * Rincian (skala, selisih, kata dikenali) dilipat agar layar tidak padat.
 */
export function SuggestionPanel({ s }: { s: Suggestion }) {
  const manual = s.label === MANUAL_REVIEW;
  const gapTriggered = s.rules.some((r) => r.id === 'small-gap');
  return (
    <section className="panel" aria-labelledby="sug-title">
      <h2 className="section-label" id="sug-title">
        Saran model
      </h2>
      <p className={`suggestion-label${manual ? ' manual' : ''}`}>
        {manual && <IconAlert size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />}
        {s.label}
      </p>
      <p className="score-kind">Skor kemiripan (0–1)</p>

      <SignalComparison s={s} />
      {gapTriggered && <GapRow s={s} />}

      {manual ? (
        <div className="manual-callout">
          <IconAlert size={16} style={{ flex: 'none', marginTop: 2 }} />
          {s.reasons.length === 1 ? (
            <p>{s.reasons[0]}</p>
          ) : (
            <ul className="reasons">
              {s.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="reason-line">{s.reasons.join(' ')}</p>
      )}

      <details className="more">
        <summary>Rincian skor</summary>
        <div className="more-body">
          <p>Skor kemiripan, bukan peluang. Garis putus = ambang {fmt(THRESHOLDS.minTop)}.</p>
          {!gapTriggered && <GapRow s={s} />}
          <KnownTokens s={s} />
        </div>
      </details>
    </section>
  );
}

export function KnownTokens({ s }: { s: Suggestion }) {
  return (
    <div className="tokens">
      <span>
        Kata dikenali: <strong className="num">{s.knownTokens.length}</strong>
      </span>
      {s.knownTokens.length > 0 && (
        <ul aria-label="Kata yang dikenali">
          {s.knownTokens.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
