import { useLayoutEffect, useRef, useState } from 'react';
import type { Ticket } from '../data/tickets';
import type { Decision } from '../engine/decision';
import { DESTINATIONS, type Destination, type Suggestion } from '../engine/types';
import { Dest } from './format';
import { IconSearch } from './Icons';

export type StatusFilter = 'semua' | 'belum' | 'selesai';
export interface InboxFilters {
  query: string;
  status: StatusFilter;
  dest: 'semua' | Destination;
}

interface Props {
  tickets: Ticket[];
  visible: Ticket[];
  suggestions: Map<string, Suggestion>;
  decisions: Record<string, Decision>;
  filters: InboxFilters;
  onFilters: (f: InboxFilters) => void;
  selectedId?: string;
  scrollRef: { current: number };
  narrow: boolean;
}

export function filterTickets(
  tickets: Ticket[],
  f: InboxFilters,
  suggestions: Map<string, Suggestion>,
  decisions: Record<string, Decision>,
): Ticket[] {
  const q = f.query.trim().toLocaleLowerCase('id');
  return tickets.filter((t) => {
    const d = decisions[t.id];
    if (f.status === 'belum' && d) return false;
    if (f.status === 'selesai' && !d) return false;
    if (f.dest !== 'semua') {
      const shown = d ? d.final : suggestions.get(t.id)?.label;
      if (shown !== f.dest) return false;
    }
    if (q) {
      const hay = `${t.id} ${t.summary} ${t.text}`.toLocaleLowerCase('id');
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function Inbox({ tickets, visible, suggestions, decisions, filters, onFilters, selectedId, scrollRef, narrow }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const open = tickets.filter((t) => !decisions[t.id]).length;
  const filtered = filters.query.trim() !== '' || filters.status !== 'semua' || filters.dest !== 'semua';
  const activeFilters = (filters.status !== 'semua' ? 1 : 0) + (filters.dest !== 'semua' ? 1 : 0);
  // Filter tambahan dilipat; terbuka otomatis bila ada yang aktif.
  const [showFilters, setShowFilters] = useState(activeFilters > 0);

  // Pulihkan posisi daftar saat kembali dari detail (mobile memakai scroll halaman).
  useLayoutEffect(() => {
    if (narrow) window.scrollTo(0, scrollRef.current);
    else if (listRef.current) listRef.current.scrollTop = scrollRef.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow]);

  const remember = () => {
    scrollRef.current = narrow ? window.scrollY : (listRef.current?.scrollTop ?? 0);
  };

  return (
    <aside className="inbox" aria-labelledby="inbox-title">
      <div className="inbox-tools">
        <h2 id="inbox-title" className="sr-only">
          Kotak masuk aduan
        </h2>
        <div>
          <label className="field-label" htmlFor="q">
            Cari aduan
          </label>
          <div className="search">
            <IconSearch />
            <input
              id="q"
              className="input"
              type="search"
              value={filters.query}
              placeholder="ID, ringkasan, atau isi"
              autoComplete="off"
              onChange={(e) => onFilters({ ...filters, query: e.target.value })}
            />
          </div>
        </div>
        <button
          type="button"
          className="btn filter-toggle"
          aria-expanded={showFilters}
          aria-controls="inbox-filters"
          onClick={() => setShowFilters((v) => !v)}
        >
          Filter{activeFilters > 0 && <span className="num"> · {activeFilters} aktif</span>}
        </button>
        <div className="filters" id="inbox-filters" hidden={!showFilters}>
          <div>
            <label className="field-label" htmlFor="f-status">
              Status
            </label>
            <select
              id="f-status"
              className="select"
              value={filters.status}
              onChange={(e) => onFilters({ ...filters, status: e.target.value as StatusFilter })}
            >
              <option value="semua">Semua</option>
              <option value="belum">Belum ditinjau</option>
              <option value="selesai">Selesai</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="f-dest">
              Saran / tujuan
            </label>
            <select
              id="f-dest"
              className="select"
              value={filters.dest}
              onChange={(e) => onFilters({ ...filters, dest: e.target.value as InboxFilters['dest'] })}
            >
              <option value="semua">Semua</option>
              {DESTINATIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="inbox-count" aria-live="polite">
          <span className="num">{visible.length}</span>/<span className="num">{tickets.length}</span> aduan ·{' '}
          <span className="num">{open}</span> belum ditinjau
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="empty">
          <strong>Kotak masuk kosong.</strong>
          <span>Tambah lewat Aduan baru.</span>
          <a className="btn" href="#/baru">
            Buat aduan baru
          </a>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <strong>Tidak ada aduan yang cocok.</strong>
          <span>
            {filters.query.trim() ? <>Tidak ada hasil untuk “{filters.query.trim()}”.</> : 'Tidak ada hasil untuk filter ini.'}
          </span>
          {filtered && (
            <button type="button" className="btn" onClick={() => onFilters({ query: '', status: 'semua', dest: 'semua' })}>
              Reset pencarian
            </button>
          )}
        </div>
      ) : (
        <ul className="ticket-list" ref={listRef} onScroll={narrow ? undefined : remember} aria-label="Daftar aduan">
          {visible.map((t) => {
            const d = decisions[t.id];
            const s = suggestions.get(t.id);
            return (
              <li key={t.id}>
                <a
                  href={`#/tiket/${t.id}`}
                  className="ticket-link"
                  aria-current={selectedId === t.id ? 'true' : undefined}
                  onClick={remember}
                >
                  <span className="ticket-meta">
                    <span className="num">{t.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="num">{t.receivedAt}</span>
                    {d ? (
                      <span className="status status-done" key="done">Selesai</span>
                    ) : (
                      <span className="status status-open" key="open">Belum ditinjau</span>
                    )}
                  </span>
                  <span className="ticket-summary" style={{ display: 'block' }}>
                    {t.summary}
                  </span>
                  <span className="ticket-dest">
                    {d ? 'Tujuan:' : 'Saran:'} {d ? <Dest value={d.final} /> : s && <Dest value={s.label} />}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
