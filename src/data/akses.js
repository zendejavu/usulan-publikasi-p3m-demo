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
    { id: 'beranda', label: 'Beranda' },
    { id: 'baru', label: 'Buat Usulan Baru' },
    { id: 'saya', label: 'Usulan Saya' },
    { id: 'draft', label: 'Draft Usulan', badgeKey: 'draftSaya' },
    { id: 'perbaiki', label: 'Perbaiki Usulan', badgeKey: 'perbaikiSaya' },
    { id: 'panduan', label: 'Panduan Penggunaan' },
  ],
  admin: [
    { id: 'beranda', label: 'Dashboard Overview' },
    { id: 'semua', label: 'Semua Usulan', badgeKey: 'verifikasi' },
    { id: 'verifikasi', label: 'Antrean Verifikasi', badgeKey: 'verifikasi' },
    { id: 'sk', label: 'Penerbitan SK Direktur', badgeKey: 'siapSk' },
    { id: 'keuangan', label: 'Proses Keuangan', badgeKey: 'siapKeuangan' },
    { id: 'anggaran', label: 'Anggaran Publikasi' },
    { id: 'besaran', label: 'Besaran Nilai Bantuan' },
    {
      id: 'master', label: 'Pengaturan Master',
      anak: [
        { id: 'master-users', label: 'Users & Verifikator' },
        { id: 'master-hubungkan', label: 'Hubungkan Usulan', badgeKey: 'tanpaAkun' },
        { id: 'master-log-notifikasi', label: 'Log Notifikasi Email' },
        { id: 'master-jurusan', label: 'Jurusan' },
        { id: 'master-prodi', label: 'Prodi' },
      ],
    },
    { id: 'waktu', label: 'Atur Waktu Submisi' },
    { id: 'rekap', label: 'Rekap & Laporan' },
    { id: 'panduan', label: 'Panduan Penggunaan' },
  ],
  ketua: [
    { id: 'beranda', label: 'Dashboard Overview' },
    { id: 'semua', label: 'Semua Usulan' },
    { id: 'persetujuan', label: 'Persetujuan', badgeKey: 'persetujuan' },
    { id: 'rekap', label: 'Rekap & Laporan' },
    { id: 'panduan', label: 'Panduan Penggunaan' },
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
