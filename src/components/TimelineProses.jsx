import { statusInfo } from '../data/akses.js'
import { formatTanggalId } from '../utils/format.js'

// Komponen timeline pada modal halaman Detail Usulan: (1) TimelineProses
// memuat alur proses sesuai flowchart pengelolaan usulan P3M, dan
// (2) RiwayatWaktu memuat timeline waktu nyata milik satu usulan
// dari riwayat prosesnya - sebagai transparansi waktu dari usulan
// diajukan hingga diterima/ditolak.
export const TAHAP_FLOWCHART = [
  { id: 'pengajuan', label: 'Pengajuan Usulan', aktor: 'Pengusul' },
  { id: 'verifikasi', label: 'Verifikasi Tim Publikasi Ilmiah', aktor: 'Tim Publikasi Ilmiah' },
  { id: 'perbaikan', label: 'Perbaikan (bila diminta)', aktor: 'Pengusul' },
  { id: 'persetujuan', label: 'Persetujuan Ketua P3M', aktor: 'Ketua P3M' },
  { id: 'sk', label: 'Penerbitan SK Direktur', aktor: 'P3M / Direktur' },
  { id: 'keuangan', label: 'Proses Keuangan & Pencairan', aktor: 'Bagian Keuangan' },
]

function indeksTahapAktif(record) {
  if (!record) return 0
  switch (record.status) {
    case 'draft': return 0
    case 'terkirim': return 1
    case 'diperbaiki': return 2
    case 'diterima': return record.keuangan ? 6 : record.sk ? 5 : record.disetujuiKetua ? 4 : 3
    case 'ditolak': return -1
    default: return 0
  }
}

function labelRiwayat(status) {
  if (status === 'disetujui') return 'Disetujui Ketua P3M'
  if (status === 'sk') return 'SK Direktur Diterbitkan'
  if (status === 'keuangan') return 'Sudah di Keuangan / Pencairan'
  if (status === 'keuangan-batal') return 'Tanda Keuangan Dibatalkan'
  if (status === 'koreksi-data') return 'Koreksi Data Administrasi'
  if (status === 'iku6') return 'Field IKU 6 Diperbarui'
  if (status === 'draft') return 'Draft Disimpan'
  if (status === 'terkirim') return 'Usulan Dikirim'
  return statusInfo(status).label
}

export default function TimelineProses({ record }) {
  const aktif = indeksTahapAktif(record)
  const ditolak = record?.status === 'ditolak'
  return (
    <div>
      <p className="petunjuk">
        Alur pengelolaan usulan sesuai flowchart P3M POLNES - dari pengajuan hingga pencairan.
        Tahap yang sedang berjalan pada usulan ini ditandai.
      </p>
      <ol className="alur">
        {TAHAP_FLOWCHART.map((t, i) => {
          const kelas = ditolak ? (i <= 1 ? 'selesai' : '') : i < aktif ? 'selesai' : i === aktif ? 'aktif' : ''
          return (
            <li key={t.id} className={'alur-langkah ' + kelas}>
              <span className="alur-nomor">{i + 1}</span>
              <span className="alur-label">{t.label}</span>
              <span className="alur-aktor">{t.aktor}</span>
            </li>
          )
        })}
      </ol>
      {ditolak && <p className="error-text">Usulan ini berstatus Ditolak - proses berhenti pada tahap verifikasi/persetujuan.</p>}
    </div>
  )
}

// Riwayat waktu satu usulan dari riwayat prosesnya — ditampilkan
// pada modal "Riwayat Usulan" di halaman Detail Usulan.
// Nama pribadi petugas tidak ditampilkan kepada pengusul: pada riwayat
// yang dilihat pengusul, nama verifikator diganti label jabatannya
// (Tim Publikasi Ilmiah / Ketua P3M / Keuangan POLNES). Nama asli tetap
// tersimpan di data dan tetap terlihat pada tampilan internal Tim/Ketua.
const LABEL_UMUM_AKTOR = ['Tim Publikasi Ilmiah', 'Ketua P3M', 'Keuangan POLNES', 'Pengusul', 'Sistem', '-']
export function aktorPublik(r) {
  const oleh = String(r.oleh || '').trim()
  if (!oleh || LABEL_UMUM_AKTOR.includes(oleh)) return oleh || '-'
  switch (r.status) {
    case 'terkirim':
    case 'draft':
      return oleh // tindakan pengusul sendiri — namanya sendiri
    case 'disetujui':
      return 'Ketua P3M'
    case 'keuangan':
      return 'Keuangan POLNES'
    case 'ditolak':
      return /ketua/i.test(r.catatan || '') ? 'Ketua P3M' : 'Tim Publikasi Ilmiah'
    default: // diterima, diperbaiki, sk, dan tahap petugas lainnya
      return 'Tim Publikasi Ilmiah'
  }
}

export function RiwayatWaktu({ record, samarkan = false }) {
  if (!record) {
    return <p className="petunjuk">Belum ada usulan untuk ditampilkan riwayat waktunya.</p>
  }
  return (
    <ul className="timeline">
      {(record.riwayat || []).map((r, i) => (
        <li key={i} className="timeline-item">
          <span className="timeline-titik" />
          <div>
            <strong>{labelRiwayat(r.status)}</strong>
            <div className="usulan-meta">
              <span>{formatTanggalId(String(r.waktu).slice(0, 10))} pukul {String(r.waktu).slice(11, 16).replace(':', '.')} WIB</span>
              <span>oleh {samarkan ? aktorPublik(r) : r.oleh}</span>
            </div>
            {r.catatan && <div className="catatan-box" style={{ margin: '4px 0 0' }}>{r.catatan}</div>}
          </div>
        </li>
      ))}
    </ul>
  )
}
