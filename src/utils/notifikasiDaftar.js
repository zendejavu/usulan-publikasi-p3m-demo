import { statusInfo } from '../data/akses.js'

// Daftar notifikasi pada bel header diturunkan dari riwayat proses
// tiap usulan — sumber data yang sama dengan TimelineProses. Setiap
// perubahan status (pengiriman, verifikasi, perbaikan, persetujuan
// Ketua, penerbitan SK, sampai keuangan/pencairan) menjadi satu
// entri notifikasi, sehingga seluruh proses pengusulan terlihat
// tanpa mengubah skema data. Daftar usulan yang diteruskan App
// sudah tersaring per peran: pengusul hanya menerima usulannya
// sendiri; Tim Publikasi Ilmiah dan Ketua menerima semuanya.
function labelStatus(status) {
  if (status === 'disetujui') return 'Disetujui Ketua P3M'
  if (status === 'sk') return 'SK Direktur Diterbitkan'
  if (status === 'keuangan') return 'Sudah di Keuangan / Pencairan'
  if (status === 'terkirim') return 'Usulan Dikirim'
  return statusInfo(status).label
}

export function bangunNotifikasi(usulan, batas = 30) {
  const hasil = []
  for (const u of usulan || []) {
    for (const r of u.riwayat || []) {
      if (!r || r.status === 'draft') continue
      hasil.push({
        kunci: u.id + '|' + r.status + '|' + r.waktu,
        idUsulan: u.id,
        judul: u.judul || '(Tanpa judul)',
        nomor: u.nomor || '',
        status: r.status,
        label: labelStatus(r.status),
        oleh: r.oleh || '',
        waktu: r.waktu || '',
        catatan: r.catatan || '',
      })
    }
  }
  hasil.sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))
  return hasil.slice(0, batas)
}
