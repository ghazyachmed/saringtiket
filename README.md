# SaringTiket

Meja kerja petugas layanan tingkat pertama ISP untuk memilih antrean tujuan aduan: **Bantuan jaringan**, **Layanan penagihan**, atau **Pemeriksaan dugaan penipuan**. Sistem dapat menyarankan **Tinjauan manual**. Petugas memegang keputusan akhir. Sistem tidak memblokir nomor, membalas pelanggan, atau menetapkan pelaku penipuan.

Semua data sintetis. Aplikasi berjalan lokal tanpa API key, akun layanan, atau GPU.

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tes mesin keputusan + regresi terhadap prototipe
npm run build      # build produksi ke dist/
npm run preview    # menyajikan hasil build
npm run contrast   # rasio kontras token warna
npm run tokens     # tokens/design-tokens.json -> src/styles/tokens.css
npm run tokens:check  # cari nilai hardcoded di src/
```

## Demo live

https://saringtiket.19623060.workers.dev (Cloudflare Workers Static Assets, paket gratis). Data sintetis; semua analisis berjalan di peramban.

Deploy ulang (butuh `npx wrangler login` sekali):

```bash
npm run deploy
```

## Alur petugas

1. **Kotak masuk** – ID sintetis, ringkasan, waktu contoh, status pekerjaan (*Belum ditinjau* / *Selesai*) terpisah dari saran atau tujuan. Pencarian (ID, ringkasan, isi) dan filter status serta saran/tujuan. Kueri, filter, dan posisi daftar dipertahankan saat kembali dari detail.
2. **Detail aduan** – teks pelanggan utuh, kata yang dikenali, saran model, **perbandingan sinyal** (tiga batang pada skala 0–1 yang sama, ambang 0,27 ditandai), alasan dalam Bahasa Indonesia, dan selisih skor bila aturan selisih/tumpang tindih terlibat.
3. **Keputusan petugas** – terima saran, pilih antrean lain, atau pertahankan tinjauan manual. Alasan singkat wajib bila tujuan berbeda dari saran. Yang disimpan: saran awal, tujuan akhir, jenis (diterima/dikoreksi/ditetapkan dari tinjauan manual), alasan, waktu konfirmasi, dan durasi sesi demo. Klik ganda tidak membuat dua keputusan.
4. **Aduan baru** – teks sintetis; masukan kosong/spasi ditolak; mengubah teks membatalkan saran lama sebelum konfirmasi.
5. **Riwayat** – di memori halaman. Memuat ulang halaman menghapus riwayat sesi.
6. **Evaluasi** – memisahkan hasil sesi aktif, hasil uji terdokumentasi, dan target pilot.

## Mesin keputusan

Kode di `src/engine/`:

| Berkas | Isi |
|---|---|
| `types.ts` | Batas penyedia: `DecisionProvider.suggest(text) → Suggestion` (saran, jenis skor, nilai per kelas, alasan, aturan terpicu) |
| `training.ts` | 18 contoh latih dari prototipe (enam per kelas) |
| `tfidf.ts` | Fungsi murni: `tokenize`, `vectorize`, `buildModel`, `score`, `evaluateRules`, `classify` |
| `decision.ts` | Fungsi murni: `decide` (validasi alasan, cegah keputusan ganda), `sessionStats` (tanpa pembagian dengan nol) |

Rumus mengikuti `reference/SaringTiket.html`: huruf kecil, token `[a-z0-9]+`, token di luar kosakata diabaikan, bobot = frekuensi × (1 + ln((N + 1)/(df + 1))), normalisasi L2, pusat kelas dijumlahkan lalu dinormalisasi, kemiripan kosinus.

Tinjauan manual bila salah satu berlaku (A = skor tertinggi, B = kedua; nilai presisi penuh, pembulatan hanya untuk tampilan):

1. kurang dari dua token unik dikenal;
2. A < 0,27;
3. A − B < 0,14;
4. A > 0,28 sekaligus B > 0,18.

**Kasus penerimaan:** “Wifi putus dan penagih palsu mengaku teknisi meminta transfer.” → penipuan 0,47 · jaringan 0,19 · penagihan 0,06 → *Tinjauan manual* karena aturan keempat.

`src/engine/engine.test.ts` menjalankan `classify()` asli dari prototipe dan membandingkan label serta skor (sama persis) pada tiket demo dan kasus tepi, ditambah tes batas aturan, token tidak dikenal, tiket ambigu, konfirmasi ganda, dan saran yang dibatalkan.

## Kev (rencana, belum terhubung)

Kev adalah kandidat Decision-Making Model berbasis Qwen. Dalam rancangan pilot, server internal dapat menjalankan Kev melalui `/v1/systemone`. Repositori ini **belum** memiliki integrasi Kev terverifikasi, dan antarmuka tidak menampilkan respons tiruan Kev. Bila endpoint nyata tersedia, periksa kontrak API aktualnya, lalu implementasikan `DecisionProvider` baru dan ganti `provider` di `src/App.tsx`. Petugas tidak memerlukan endpoint atau GPU.

## Bukti dan evaluasi

Tiga jenis angka dipisahkan:

- **Hasil sesi aktif** – dihitung di halaman Evaluasi dari keputusan sesi. *Durasi sesi demo* = pembukaan tiket hingga konfirmasi; tanpa pembanding berpasangan angka ini tidak menunjukkan penghematan. Akurasi: *Belum diukur* (tiket demo tidak berlabel).
- **Hasil uji sintetis terdokumentasi** – lima dari delapan saran sesuai label; enam masuk tinjauan manual, termasuk dua dugaan penipuan (sumber: proposal). Delapan teks uji asli tidak tersedia sehingga tidak dijalankan ulang dan tidak direkonstruksi.
- **Target pilot** – rencana, belum diukur:

| Indikator | Target usulan |
|---|---|
| Waktu pemilahan | rata-rata turun ≥ 20% |
| Tinjauan manual | ≤ 40% dalam skenario waktu proposal (100 dtk alur lama, 60 dtk konfirmasi saran, 110 dtk tinjauan manual) |
| Salah rute akhir | selisih ≤ 0 poin persentase terhadap alur lama |
| Dugaan penipuan terlewat | 0 dari 59 kasus |
| Biaya per 1.000 tiket | rasio biaya ≤ 1,00 terhadap alur lama |

## Desain

Arah visual disusun dengan skill UI/UX Pro Max (gaya *Minimalism & Swiss*, pasangan huruf IBM Plex Sans, panduan aksesibilitas fokus, galat inline, reduced motion). Palet bawaan skill (ungu/oranye) tidak cocok untuk aplikasi operasional ISP, sehingga dipakai token dari spesifikasi: latar `#F6F7F3`, teks `#182E2D`, aksen `#075D53`, amber gelap `#7A4300` untuk tinjauan manual. Semua pasangan teks ≥ 4,5:1 dan elemen grafis ≥ 3:1 (`npm run contrast`). Font IBM Plex Sans disajikan lokal via `@fontsource`, dengan fallback sistem; angka memakai `tabular-nums`.

Aksesibilitas: tautan lewati konten, fokus terlihat, label pada semua kontrol, galat inline dengan `aria-describedby`, status berbasis teks (bukan warna saja), pengumuman `aria-live` dan perpindahan fokus setelah konfirmasi, `scroll-padding` agar fokus tidak tertutup header, `prefers-reduced-motion` dihormati, target sentuh ≥ 44 px.

## Design system

Sumber tunggal: [`tokens/design-tokens.json`](tokens/design-tokens.json), tiga lapis sesuai skill UI/UX Pro Max `design-system`:

| Lapis | Contoh | Fungsi |
|---|---|---|
| Primitive | `--primitive-color-teal-700`, `--primitive-space-4` | Nilai mentah |
| Semantic | `--color-primary`, `--color-review`, `--font-size-body`, `--motion-enter` | Makna |
| Component | `--button-primary-bg`, `--signal-fill-hot`, `--choice-selected-bg` | Per komponen |

- Ubah JSON → `npm run tokens` → `src/styles/tokens.css` (jangan diedit manual).
- `npm run tokens:check`: 0 warna hardcoded. Sisa 21 nilai px adalah media query dan ukuran tata letak tetap (lebar maks, tinggi textarea), sengaja.
- Skrip generator/validator disalin dari skill (MIT) di `scripts/vendor/`.

## Kepadatan layar

Prinsip: satu layar = satu keputusan. Yang selalu tampil hanya laporan, saran, batang sinyal, satu alasan, dan pilihan tujuan.

- **Rincian skor** (penjelasan skala, selisih, kata dikenali) dilipat. Selisih tetap tampil bila aturan selisih memicu tinjauan.
- **Filter** status dan saran dilipat di balik tombol "Filter"; terbuka otomatis bila ada yang aktif.
- **Ringkasan konfirmasi** dua baris: tujuan, lalu jenis · waktu · durasi. Saran awal dan alasan hanya bila dikoreksi.

## Micro-interaction

Semua memakai `transform`/`opacity`, 150–420 ms, dan mati otomatis bila `prefers-reduced-motion` aktif.

- Batang sinyal tumbuh dari 0 saat tiket dibuka (berurutan 60 ms).
- Tombol dan pilihan tujuan sedikit mengecil saat ditekan.
- Kolom alasan, galat, dan catatan muncul pelan di tempatnya.
- Konfirmasi: panel naik, ikon centang tergambar.
- Angka di navigasi berdenyut sekali saat berubah; status tiket berganti dengan pudar.
- Panah tombol "Berikutnya" bergeser saat disorot.

## Batas implementasi

- Riwayat dan aduan baru hanya di memori; hilang saat halaman dimuat ulang.
- Waktu pembukaan tiket di desktop mulai saat tiket tampil di panel baca (termasuk tiket pertama yang terpilih otomatis).
- Tidak ada label acuan untuk tiket demo, sehingga akurasi tidak dihitung.
- Tangkapan layar di `screenshots/` diambil dari browser bawaan aplikasi; gambar desktop diperkecil oleh alat tangkap.
