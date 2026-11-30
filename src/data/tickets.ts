// Tiket demo sintetis. Terpisah dari data latih; tidak memuat label acuan.
export interface Ticket {
  id: string;
  summary: string;
  text: string;
  /** Waktu contoh (sintetis), format HH.MM. */
  receivedAt: string;
  source: 'demo' | 'baru';
}

export const DEMO_TICKETS: Ticket[] = [
  {
    id: 'ST-24051',
    summary: 'Wifi putus dan penagih palsu minta transfer',
    text: 'Wifi putus dan penagih palsu mengaku teknisi meminta transfer.',
    receivedAt: '08.12',
    source: 'demo',
  },
  {
    id: 'ST-24052',
    summary: 'Lampu modem merah sejak pagi',
    text: 'Lampu modem merah dan wifi putus sejak pagi.',
    receivedAt: '08.19',
    source: 'demo',
  },
  {
    id: 'ST-24053',
    summary: 'Orang mengaku petugas meminta OTP',
    text: 'Seseorang mengaku petugas dan meminta OTP untuk verifikasi.',
    receivedAt: '08.31',
    source: 'demo',
  },
  {
    id: 'ST-24054',
    summary: 'Minta salinan faktur bulan lalu',
    text: 'Mohon salinan faktur pembayaran bulan lalu.',
    receivedAt: '08.44',
    source: 'demo',
  },
  {
    id: 'ST-24055',
    summary: 'Keluhan tanpa rincian',
    text: 'Tolong cek masalah saya.',
    receivedAt: '08.52',
    source: 'demo',
  },
  {
    id: 'ST-24056',
    summary: 'Internet sering putus saat hujan',
    text:
      'Selamat pagi. Sejak tiga hari terakhir internet di rumah saya putus berulang, terutama saat hujan sore. ' +
      'Lampu LOS di modem kadang berkedip merah lalu kembali normal setelah sekitar sepuluh menit. ' +
      'Saya sudah mematikan dan menyalakan ulang modem beberapa kali, mencabut kabel daya selama satu menit, ' +
      'dan memeriksa kabel di depan rumah, tetapi tidak ada yang tampak putus. Anak saya sekolah daring dan ' +
      'pekerjaan saya juga membutuhkan koneksi stabil pada jam kerja. Mohon dibantu dijadwalkan pemeriksaan ' +
      'sambungan rumah. Alamat dan nomor pelanggan sama seperti yang tercatat di sistem.',
    receivedAt: '09.03',
    source: 'demo',
  },
  {
    id: 'ST-24057',
    summary: 'Sudah bayar, tagihan belum berubah',
    text: 'Saya sudah bayar lewat bank kemarin tetapi tagihan resmi di aplikasi belum berubah.',
    receivedAt: '09.10',
    source: 'demo',
  },
  {
    id: 'ST-24058',
    summary: 'Pesan minta biaya pemasangan ke rekening pribadi',
    text: 'Ada pesan yang mengatasnamakan provider dan meminta transfer biaya pemasangan ke rekening pribadi.',
    receivedAt: '09.26',
    source: 'demo',
  },
  {
    id: 'ST-24059',
    summary: 'Tagihan bulan ini naik, ada teknisi menelepon',
    text: 'Tagihan bulan ini lebih besar dari biasanya, lalu ada orang mengaku teknisi menelepon soal pembayaran.',
    receivedAt: '09.40',
    source: 'demo',
  },
  {
    id: 'ST-24060',
    summary: 'Kapan jatuh tempo tagihan',
    text: 'Kapan jatuh tempo tagihan bulanan saya? Saya ingin minta rincian pembayaran juga.',
    receivedAt: '09.58',
    source: 'demo',
  },
];
