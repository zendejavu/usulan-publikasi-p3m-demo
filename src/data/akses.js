// Definisi hak akses (peran), menu sidebar per peran, dan status usulan.
// Tiga hak akses: 'pengusul' (dosen pengusul), 'admin' (Tim Publikasi Ilmiah),
// 'ketua' (Ketua P3M). Setiap peran memiliki menu sidebar berbeda.

export const PERAN_LABEL = {
  pengusul: 'Pengusul',
  admin: 'Tim Publikasi Ilmiah',
  ketua: 'Ketua P3M',
}

export const MENU_SIDEBAR = {
  pengusul: [
    { seksi: 'Utama' },
    { id: 'beranda', label: 'Beranda', ikon: 'beranda' },
    { seksi: 'Usulan Saya' },
    { id: 'baru', label: 'Buat Usulan Baru', ikon: 'tambah' },
    { id: 'saya', label: 'Usulan Saya', ikon: 'daftar' },
    { id: 'draft', label: 'Draft Usulan', ikon: 'draft', badgeKey: 'draftSaya' },
    { id: 'perbaiki', label: 'Perbaiki Usulan', ikon: 'perbaiki', badgeKey: 'perbaikiSaya' },
    { seksi: 'Agenda' },
    { id: 'agenda-publikasi', label: 'Agenda Publikasi', ikon: 'waktu' },
    { seksi: 'Bantuan' },
    { id: 'panduan', label: 'Panduan Penggunaan', ikon: 'panduan' },
  ],
  admin: [
    { seksi: 'Utama' },
    { id: 'beranda', label: 'Dashboard', ikon: 'beranda' },
    { seksi: 'Proses Usulan' },
    { id: 'semua', label: 'Semua Usulan', ikon: 'daftar', badgeKey: 'verifikasi' },
    { id: 'verifikasi', label: 'Antrean Verifikasi', ikon: 'periksa', badgeKey: 'verifikasi' },
    { id: 'sk', label: 'Penerbitan SK Direktur', ikon: 'sk', badgeKey: 'siapSk' },
    { id: 'keuangan', label: 'Proses Keuangan', ikon: 'keuangan', badgeKey: 'siapKeuangan' },
    { seksi: 'Laporan' },
    { id: 'rekap', label: 'Rekap & Laporan', ikon: 'rekap' },
    { id: 'iku6', label: 'Perhitungan IKU 6', ikon: 'rekap' },
    { seksi: 'Agenda' },
    { id: 'agenda-tahunan', label: 'Agenda Tahunan', ikon: 'waktu' },
    { seksi: 'Anggaran' },
    { id: 'anggaran', label: 'Anggaran Publikasi', ikon: 'anggaran' },
    { id: 'besaran', label: 'Besaran Nilai Bantuan', ikon: 'besaran' },
    { seksi: 'Pengaturan' },
    { id: 'waktu', label: 'Atur Waktu Submisi', ikon: 'waktu' },
    {
      id: 'master', label: 'Pengaturan Master', ikon: 'master',
      anak: [
        { id: 'master-users', label: 'Pengguna & Verifikator', ikon: 'pengguna' },
        { id: 'master-hubungkan', label: 'Hubungkan Usulan', ikon: 'tautan', badgeKey: 'tanpaAkun' },
        { id: 'master-log-notifikasi', label: 'Log Notifikasi Email', ikon: 'email' },
        { id: 'master-jurusan', label: 'Jurusan', ikon: 'gedung' },
        { id: 'master-prodi', label: 'Prodi', ikon: 'buku' },
      ],
    },
    { seksi: 'Bantuan' },
    { id: 'panduan', label: 'Panduan Penggunaan', ikon: 'panduan' },
  ],
  ketua: [
    { seksi: 'Utama' },
    { id: 'beranda', label: 'Dashboard', ikon: 'beranda' },
    { id: 'persetujuan', label: 'Persetujuan', ikon: 'setuju', badgeKey: 'persetujuan' },
    { seksi: 'Pemantauan' },
    { id: 'semua', label: 'Semua Usulan', ikon: 'daftar' },
    { id: 'rekap', label: 'Rekap & Laporan', ikon: 'rekap' },
    { id: 'iku6', label: 'Perhitungan IKU 6', ikon: 'rekap' },
    { seksi: 'Bantuan' },
    { id: 'panduan', label: 'Panduan Penggunaan', ikon: 'panduan' },
  ],
}

// Status usulan yang tampil pada Beranda dan daftar usulan.
// 'terkirim' = sudah dikirim pengusul, menunggu verifikasi Tim Publikasi Ilmiah.
export const STATUS_USULAN = [
  { id: 'draft', label: 'Draft', kelas: 'draft' },
  { id: 'terkirim', label: 'Menunggu Verifikasi', kelas: 'terkirim' },
  { id: 'diperbaiki', label: 'Usulan Diperbaiki', kelas: 'diperbaiki' },
  { id: 'diterima', label: 'Usulan Diterima', kelas: 'diterima' },
  { id: 'ditolak', label: 'Usulan Ditolak', kelas: 'ditolak' },
]

export function statusInfo(id) {
  return STATUS_USULAN.find((s) => s.id === id) || STATUS_USULAN[1]
}
