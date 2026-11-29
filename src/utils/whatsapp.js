// Utilitas notifikasi WhatsApp untuk transparansi proses usulan.
// Setiap hasil verifikasi Tim Publikasi Ilmiah dikirim ke WhatsApp pengusul
// melalui tautan wa.me (kode negara Indonesia +62): Admin menekan
// tombol kirim pada halaman Verifikasi, WhatsApp terbuka dengan pesan
// bukti verifikasi yang sudah terisi, lalu Admin menekan Kirim.
// (Pengiriman otomatis tanpa klik memerlukan WhatsApp Business API.)

import { formatTanggalId } from './format.js'

/** Normalisasi nomor HP Indonesia menjadi format wa.me: 62xxxxxxxxxx. */
export function normalisasiNomorWa(nomor) {
  let d = String(nomor || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (d.startsWith('62')) d = d
  else if (d.startsWith('8')) d = '62' + d
  return d
}

/** Susun pesan bukti verifikasi untuk pengusul. */
export function buatPesanVerifikasi(record, statusLabel, catatan, namaAdmin) {
  const tanggal = formatTanggalId(new Date().toISOString().slice(0, 10))
  const baris = [
    '*NOTIFIKASI VERIFIKASI USULAN BANTUAN PUBLIKASI ILMIAH*',
    'P3M - Politeknik Negeri Samarinda',
    '',
    'Yth. Bapak/Ibu ' + (record.nama || 'Pengusul') + ',',
    'Usulan Bantuan Publikasi Ilmiah Anda telah diverifikasi oleh Tim Publikasi Ilmiah pada ' + tanggal + '.',
    '',
    'Nomor Registrasi: ' + (record.nomor || '-'),
    'Kategori: ' + (record.kategori || '-'),
    'Judul: ' + (record.judul || '-'),
    'Hasil Verifikasi: *' + statusLabel + '*',
    'Catatan Admin: ' + (catatan && catatan.trim() ? catatan.trim() : '-'),
    '',
    'Pesan ini adalah bukti transparansi proses usulan publikasi ilmiah di P3M POLNES.',
    'Diverifikasi oleh: ' + (namaAdmin || 'Tim Publikasi Ilmiah'),
  ]
  return baris.join('\n')
}

/** Tautan wa.me/<nomor>?text=<pesan> - kosong bila nomor tidak tersedia. */
export function buatTautanWa(nomor, pesan) {
  const tujuan = normalisasiNomorWa(nomor)
  if (!tujuan) return ''
  return 'https://wa.me/' + tujuan + '?text=' + encodeURIComponent(pesan)
}
