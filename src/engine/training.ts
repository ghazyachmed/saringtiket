import type { Queue } from './types';

/** 18 contoh latih dari prototipe SaringTiket.html (enam per kelas). Data sintetis. */
export const TRAINING: Record<Queue, string[]> = {
  'Pemeriksaan dugaan penipuan': [
    'penagih palsu mengaku petugas internet meminta transfer',
    'orang mengaku teknisi meminta kode otp saya',
    'pesan palsu meminta transfer biaya pemasangan',
    'penipu mengatasnamakan provider meminta pembayaran pribadi',
    'tagihan palsu dari orang yang menyamar petugas',
    'orang asing meminta otp dengan dalih verifikasi',
  ],
  'Bantuan jaringan': [
    'wifi putus lampu modem merah',
    'internet lambat sejak pagi modem bermasalah',
    'jaringan mati koneksi terputus total',
    'wifi tidak tersambung modem mati',
    'internet putus berulang saat hujan',
    'lampu los merah sambungan rumah terputus',
  ],
  'Layanan penagihan': [
    'sudah bayar tetapi tagihan resmi belum berubah',
    'minta salinan faktur tagihan bulanan',
    'mohon rincian pembayaran tagihan bulan lalu',
    'ingin cek status pembayaran resmi',
    'minta bukti pembayaran dan faktur',
    'kapan jatuh tempo tagihan bulanan',
  ],
};
