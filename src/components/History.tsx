import type { Decision } from '../engine/decision';
import { Dest, KIND_CLASS, KIND_LABEL, clock, duration } from './format';
import { IconArrowRight, IconInfo } from './Icons';

export function History({ decisions }: { decisions: Decision[] }) {
  const list = [...decisions].sort((a, b) => b.confirmedAt - a.confirmedAt);
  const corrections = list.filter((d) => d.kind === 'dikoreksi').length;
  return (
    <div className="page">
      <h1 className="page-title">Riwayat</h1>
      <p className="page-lead" style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
        <IconInfo style={{ flex: 'none', marginTop: 3 }} />
        Hanya untuk sesi ini. Muat ulang = riwayat hilang.
      </p>
      {list.length === 0 ? (
        <div className="empty" style={{ justifyItems: 'start', textAlign: 'left', padding: '24px 0' }}>
          <strong>Belum ada keputusan.</strong>
          <a className="btn" href="#/">
            Buka kotak masuk
          </a>
        </div>
      ) : (
        <>
          <p className="footer-note" style={{ marginBottom: 12 }}>
            <span className="num">{list.length}</span> keputusan · <span className="num">{corrections}</span> koreksi petugas
          </p>
          <ol className="history" aria-label="Keputusan terbaru lebih dulu">
            {list.map((d) => (
              <li key={d.ticketId}>
                <span className="h-time num">{clock(d.confirmedAt)}</span>
                <span className="h-route">
                  <a href={`#/tiket/${d.ticketId}`} className="num">
                    {d.ticketId}
                  </a>
                  <span className={KIND_CLASS[d.kind]}>{KIND_LABEL[d.kind]}</span>
                  <span style={{ flexBasis: '100%', height: 0 }} />
                  <span className={d.kind === 'dikoreksi' ? 'strike' : undefined}>
                    <span className="sr-only">Saran awal: </span>
                    <Dest value={d.suggested} />
                  </span>
                  <IconArrowRight className="arrow" />
                  <span>
                    <span className="sr-only">Tujuan akhir: </span>
                    <Dest value={d.final} strong />
                  </span>
                </span>
                <span className="h-dur num" title="Durasi sesi demo: pembukaan tiket hingga konfirmasi">
                  {duration(d.durationMs)}
                </span>
                {d.reason && <span className="h-reason">Alasan: {d.reason}</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
