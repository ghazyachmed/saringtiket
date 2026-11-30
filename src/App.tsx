import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { DEMO_TICKETS, type Ticket } from './data/tickets';
import { createTfidfProvider } from './engine/tfidf';
import { decide, type Decision } from './engine/decision';
import type { Destination, Suggestion } from './engine/types';
import { Inbox, filterTickets, type InboxFilters } from './components/Inbox';
import { TicketDetail } from './components/TicketDetail';
import { Compose } from './components/Compose';
import { History } from './components/History';
import { Evaluation } from './components/Evaluation';
import { IconLogo } from './components/Icons';
import { hhmm } from './components/format';

// Penyedia keputusan aktif. Ganti di sini bila penyedia lain sudah terverifikasi.
const provider = createTfidfProvider();

type Route =
  | { view: 'inbox'; ticketId?: string }
  | { view: 'baru' }
  | { view: 'riwayat' }
  | { view: 'evaluasi' };

function parseHash(h: string): Route {
  const m = h.match(/^#\/tiket\/([\w-]+)$/);
  if (m) return { view: 'inbox', ticketId: decodeURIComponent(m[1]) };
  if (h === '#/baru') return { view: 'baru' };
  if (h === '#/riwayat') return { view: 'riwayat' };
  if (h === '#/evaluasi') return { view: 'evaluasi' };
  return { view: 'inbox' };
}

function useHash(): string {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    () => location.hash,
  );
}

function useMedia(q: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(q);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => matchMedia(q).matches,
  );
}

const ERRORS: Record<string, string> = {
  'sudah-diputuskan': 'Sudah dikonfirmasi sebelumnya.',
  'alasan-kosong': 'Isi alasan: tujuan berbeda dari saran.',
  'saran-tidak-ada': 'Saran batal. Analisis ulang dulu.',
};

export default function App() {
  const route = parseHash(useHash());
  const narrow = useMedia('(max-width: 767px)');

  const [tickets, setTickets] = useState<Ticket[]>(DEMO_TICKETS);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [filters, setFilters] = useState<InboxFilters>({ query: '', status: 'semua', dest: 'semua' });
  const [announce, setAnnounce] = useState('');
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const decided = useRef(new Set<string>()); // penjaga sinkron terhadap klik ganda
  const openedAt = useRef<Record<string, number>>({});
  const scrollRef = useRef(0);
  const seq = useRef(90001);

  const suggestions = useMemo(() => {
    const m = new Map<string, Suggestion>();
    for (const t of tickets) m.set(t.id, provider.suggest(t.text));
    return m;
  }, [tickets]);

  const visible = useMemo(
    () => filterTickets(tickets, filters, suggestions, decisions),
    [tickets, filters, suggestions, decisions],
  );

  const onOpened = useCallback((id: string) => {
    if (openedAt.current[id] == null) openedAt.current[id] = Date.now();
  }, []);

  const record = useCallback((d: Decision) => {
    decided.current.add(d.ticketId);
    setDecisions((prev) => ({ ...prev, [d.ticketId]: d }));
    setAnnounce(`Keputusan tersimpan. ${d.ticketId} diarahkan ke ${d.final}.`);
  }, []);

  const confirmTicket = (id: string) => (final: Destination, reason: string) => {
    const r = decide({
      ticketId: id,
      suggestion: suggestions.get(id) ?? null,
      final,
      reason,
      openedAt: openedAt.current[id] ?? null,
      now: Date.now(),
      alreadyDecided: decided.current.has(id),
    });
    if (!r.ok) return ERRORS[r.error];
    record(r.decision);
    return null;
  };

  const confirmNew = (text: string, suggestion: Suggestion, analyzedAt: number, final: Destination, reason: string) => {
    const id = `ST-${seq.current}`;
    const r = decide({ ticketId: id, suggestion, final, reason, openedAt: analyzedAt, now: Date.now(), alreadyDecided: decided.current.has(id) });
    if (!r.ok) return ERRORS[r.error];
    seq.current += 1;
    const summary = text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text;
    setTickets((prev) => [{ id, summary, text, receivedAt: hhmm(Date.now()), source: 'baru' }, ...prev]);
    record(r.decision);
    setLastCreatedId(id);
    return null;
  };

  // Desktop: aduan terpilih langsung tampil. Mobile: daftar dan detail bergantian.
  const selectedId =
    route.view === 'inbox' ? (route.ticketId ?? (narrow ? undefined : (visible[0] ?? tickets[0])?.id)) : undefined;
  const selected = selectedId ? tickets.find((t) => t.id === selectedId) : undefined;
  const nextOpenId = useMemo(() => {
    const nextIn = (pool: Ticket[]) => {
      const idx = pool.findIndex((t) => t.id === selectedId);
      const after = [...pool.slice(idx + 1), ...pool.slice(0, Math.max(idx, 0))];
      return after.find((t) => !decisions[t.id] && t.id !== selectedId)?.id;
    };
    // Utamakan daftar yang sedang difilter, lalu seluruh kotak masuk.
    return nextIn(visible) ?? nextIn(tickets);
  }, [visible, tickets, selectedId, decisions]);

  useEffect(() => {
    const names = { inbox: selected ? `${selected.id} · Kotak masuk` : 'Kotak masuk', baru: 'Aduan baru', riwayat: 'Riwayat', evaluasi: 'Evaluasi' };
    document.title = `${names[route.view]} · SaringTiket`;
  }, [route.view, selected]);

  const openCount = tickets.filter((t) => !decisions[t.id]).length;
  const decisionList = Object.values(decisions);

  return (
    <div className="app">
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Lewati ke konten
      </a>
      <header className="topbar">
        <a href="#/" className="brand">
          <IconLogo /> SaringTiket
        </a>
        <nav className="nav" aria-label="Navigasi utama">
          <a href="#/" aria-current={route.view === 'inbox' ? 'page' : undefined}>
            Kotak masuk <span className="count" key={`o${openCount}`}>{openCount}</span>
          </a>
          <a href="#/baru" aria-current={route.view === 'baru' ? 'page' : undefined}>
            Aduan baru
          </a>
          <a href="#/riwayat" aria-current={route.view === 'riwayat' ? 'page' : undefined}>
            Riwayat <span className="count" key={`r${decisionList.length}`}>{decisionList.length}</span>
          </a>
          <a href="#/evaluasi" aria-current={route.view === 'evaluasi' ? 'page' : undefined}>
            Evaluasi
          </a>
        </nav>
        <p className="topbar-note">Demo lokal · data sintetis</p>
      </header>

      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>

      {route.view === 'inbox' ? (
        <div className="workspace" data-mobile={selected || route.ticketId ? 'detail' : 'list'}>
          <Inbox
            tickets={tickets}
            visible={visible}
            suggestions={suggestions}
            decisions={decisions}
            filters={filters}
            onFilters={setFilters}
            selectedId={selectedId}
            scrollRef={scrollRef}
            narrow={narrow}
          />
          <main className="reader" id="main" tabIndex={-1}>
            {selected ? (
              <TicketDetail
                key={selected.id}
                ticket={selected}
                suggestion={suggestions.get(selected.id)!}
                decision={decisions[selected.id]}
                narrow={narrow}
                onOpened={onOpened}
                onConfirm={confirmTicket(selected.id)}
                nextOpenId={nextOpenId}
              />
            ) : route.ticketId ? (
              <div className="empty" style={{ justifyItems: 'start', textAlign: 'left' }}>
                <strong>Aduan {route.ticketId} tidak ditemukan.</strong>
                <span>Aduan baru hilang saat halaman dimuat ulang.</span>
                <a className="btn" href="#/">
                  Kembali ke kotak masuk
                </a>
              </div>
            ) : (
              <div className="empty">
                <strong>Pilih aduan dari daftar.</strong>
              </div>
            )}
          </main>
        </div>
      ) : (
        <main id="main" tabIndex={-1}>
          {route.view === 'baru' && <Compose provider={provider} onConfirm={confirmNew} lastCreatedId={lastCreatedId} />}
          {route.view === 'riwayat' && <History decisions={decisionList} />}
          {route.view === 'evaluasi' && <Evaluation decisions={decisionList} />}
        </main>
      )}
    </div>
  );
}
