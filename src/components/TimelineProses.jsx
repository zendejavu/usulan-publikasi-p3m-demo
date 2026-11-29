import { statusInfo } from '../data/akses.js'
import { formatTanggalId } from '../utils/format.js'

// Section timeline pada halaman Detail Usulan: (1) alur proses sesuai flowchart
// pengelolaan usulan P3M, dan (2) timeline waktu nyata milik satu
// usulan dari riwayat prosesnya - sebagai transparansi waktu dari
// usulan diajukan hingga diterima/ditolak.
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
    case 'diterima': return record.sk ? 5 : record.disetujuiKetua ? 4 : 3
    case 'ditolak': return -1
    default: return 0
  }
}

function labelRiwayat(status) {
  if (status === 'disetujui') return 'Disetujui Ketua P3M'
  if (status === 'sk') return 'SK Direktur Diterbitkan'
  if (status === 'draft') return 'Draft Disimpan'
  if (status === 'terkirim') return 'Usulan Dikirim'
  return statusInfo(status).label
}

export default function TimelineProses({ record }) {
  const aktif = indeksTahapAktif(record)
  const ditolak = record?.status === 'ditolak'
  return (
    <div style={{ marginTop: 26 }}>
      <h2>Timeline &amp; Transparansi Proses</h2>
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

      {record ? (
        <>
          <h3 style={{ marginTop: 20 }}>Riwayat Waktu - {record.judul}</h3>
          <ul className="timeline">
            {(record.riwayat || []).map((r, i) => (
              <li key={i} className="timeline-item">
                <span className="timeline-titik" />
                <div>
                  <strong>{labelRiwayat(r.status)}</strong>
                  <div className="usulan-meta">
                    <span>{formatTanggalId(String(r.waktu).slice(0, 10))} pukul {String(r.waktu).slice(11, 16).replace(':', '.')} WIB</span>
                    <span>oleh {r.oleh}</span>
                  </div>
                  {r.catatan && <div className="catatan-box" style={{ margin: '4px 0 0' }}>{r.catatan}</div>}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="petunjuk">Belum ada usulan untuk ditampilkan riwayat waktunya.</p>
      )}
    </div>
  )
}
