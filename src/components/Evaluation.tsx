import { sessionStats, type Decision } from '../engine/decision';
import { duration, pct } from './format';

// Hasil uji sintetis terdokumentasi (proposal SaringTiket, bagian Hasil Uji).
// Delapan teks uji asli tidak tersedia, jadi angka ini dikutip, tidak dijalankan ulang.
const DOC_COLS = ['Penipuan', 'Jaringan', 'Penagihan', 'Manual'];
const DOC_ROWS: Array<[string, number[]]> = [
  ['Dugaan penipuan', [0, 0, 0, 2]],
  ['Gangguan jaringan', [0, 1, 0, 1]],
  ['Penagihan', [0, 0, 1, 0]],
  ['Tinjauan manual', [0, 0, 0, 3]],
];

export function Evaluation({ decisions }: { decisions: Decision[] }) {
  const s = sessionStats(decisions);
  return (
    <div className="page">
      <h1 className="page-title">Evaluasi</h1>
      <p className="page-lead">
        Tiga jenis angka, dipisah. Target bukan pencapaian.
      </p>

      <section className="eval-section" aria-labelledby="ev-session">
        <h2 id="ev-session">Hasil sesi aktif</h2>
        <p className="eval-kind">Dari keputusan di halaman ini.</p>
        <dl className="metrics">
          <div>
            <dt>Tiket dikonfirmasi</dt>
            <dd>{s.confirmed}</dd>
          </div>
          <div>
            <dt>Koreksi petugas</dt>
            <dd>{s.corrected}</dd>
          </div>
          <div>
            <dt>Saran tinjauan manual</dt>
            <dd>
              {s.manualSuggested}
              {s.manualShare != null && <small> ({pct(s.manualShare)})</small>}
            </dd>
          </div>
          <div>
            <dt>Rata-rata durasi demo</dt>
            <dd className={s.meanDurationMs == null ? 'unmeasured' : undefined}>
              {s.meanDurationMs == null ? 'Belum ada tiket' : duration(s.meanDurationMs)}
            </dd>
          </div>
          <div>
            <dt>Akurasi</dt>
            <dd className="unmeasured">Belum diukur</dd>
          </div>
        </dl>
        <ul className="caption bullets">
          <li>Durasi: buka tiket → konfirmasi. Belum menunjukkan penghematan.</li>
          <li>Akurasi: tiket demo tidak berlabel.</li>
        </ul>
      </section>

      <section className="eval-section" aria-labelledby="ev-doc">
        <h2 id="ev-doc">Hasil uji sintetis terdokumentasi</h2>
        <ul className="eval-kind bullets">
          <li>
            <strong>5 dari 8</strong> sesuai label
          </li>
          <li>
            <strong>6</strong> ke tinjauan manual, termasuk 2 dugaan penipuan
          </li>
          <li>Dikutip dari proposal; teks uji tidak tersedia untuk diuji ulang</li>
        </ul>
        <div className="matrix-wrap">
          <table className="matrix">
            <caption className="sr-only">Label acuan (baris) terhadap saran model (kolom), jumlah aduan</caption>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: 'left' }}>
                  Label acuan ↓ / saran →
                </th>
                {DOC_COLS.map((c) => (
                  <th scope="col" key={c}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DOC_ROWS.map(([row, vals], i) => (
                <tr key={row}>
                  <th scope="row">{row}</th>
                  {vals.map((v, j) => (
                    <td key={j} className={i === j ? 'diag' : undefined}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="caption">Sumber: proposal SaringTiket (30 Nov 2026). Data sintetis.</p>
      </section>

      <section className="eval-section" aria-labelledby="ev-target">
        <h2 id="ev-target">Target pilot</h2>
        <p className="eval-kind">Belum diukur. Rincian ada di README.</p>
      </section>
    </div>
  );
}
