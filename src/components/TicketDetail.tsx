import { useEffect } from 'react';
import type { Ticket } from '../data/tickets';
import type { Decision } from '../engine/decision';
import type { Destination, Suggestion } from '../engine/types';
import { DecisionForm, DecisionSummary } from './DecisionForm';
import { SuggestionPanel } from './SuggestionPanel';
import { IconBack } from './Icons';

interface Props {
  ticket: Ticket;
  suggestion: Suggestion;
  decision?: Decision;
  narrow: boolean;
  onOpened: (id: string) => void;
  onConfirm: (final: Destination, reason: string) => string | null;
  nextOpenId?: string;
}

export function TicketDetail({ ticket, suggestion, decision, narrow, onOpened, onConfirm, nextOpenId }: Props) {
  useEffect(() => {
    onOpened(ticket.id);
  }, [ticket.id, onOpened]);

  useEffect(() => {
    if (narrow) window.scrollTo(0, 0);
  }, [ticket.id, narrow]);

  return (
    <article aria-labelledby="ticket-title">
      {narrow && (
        <a href="#/" className="btn btn-ghost back-link">
          <IconBack /> Kembali ke daftar
        </a>
      )}
      <div className="detail">
        <div className="detail-main">
          <p className="detail-meta">
            <span className="num">{ticket.id}</span>
            <span className="num">{ticket.receivedAt}</span>
            {decision ? (
              <span className="status status-done">Selesai</span>
            ) : (
              <span className="status status-open">Belum ditinjau</span>
            )}
            {ticket.source === 'baru' && <span>Baru</span>}
          </p>
          <h1 className="detail-title" id="ticket-title">
            {ticket.summary}
          </h1>
          <section className="report" aria-labelledby="report-label">
            <h2 className="section-label" id="report-label">
              Laporan pelanggan
            </h2>
            <p className="report-text">{ticket.text}</p>
          </section>
        </div>
        <div className="detail-side">
          <SuggestionPanel s={suggestion} />
        </div>
        <div className="detail-decision">
          <div>
            {decision ? (
              <DecisionSummary
                decision={decision}
                onNext={nextOpenId ? () => (location.hash = `#/tiket/${nextOpenId}`) : undefined}
                nextLabel={nextOpenId ? `Berikutnya: ${nextOpenId}` : undefined}
              />
            ) : (
              <DecisionForm key={ticket.id} suggestion={suggestion} onConfirm={onConfirm} />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
