import { STATUS_USULAN } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'

// Rekapitulasi untuk Admin P3M dan Ketua P3M: jumlah usulan per
// status dan per kategori, serta tabel seluruh usulan (tanpa draft).
export default function RekapPage({ usulan }) {
  const perStatus = STATUS_USULAN.map((s) => ({
    ...s, jumlah: usulan.filter((u) => u.status === s.id).length,
  }))
  const kategoriUnik = [...new Set(usulan.map((u) => u.kategori || '-'))]
  const pg = usePaginasi(usulan, { awal: 10 })
  return (
    <div className="card">
      <h1>Rekapitulasi Usulan</h1>
      <p className="lead">Ringkasan seluruh usulan Bantuan Publikasi Ilmiah Tahun 2026 (draft pengusul tidak termasuk).</p>
      <h2>Per Status</h2>
      <div className="stat-grid">
        {perStatus.filter((s) => s.id !== 'draft').map((s) => (
          <div key={s.id} className={'stat-card ' + s.kelas}>
            <span className="angka">{s.jumlah}</span>
            <span className="lbl">{s.label}</span>
          </div>
        ))}
      </div>
      <h2>Per Kategori</h2>
      <div className="tabel-wrap">
        <table className="tabel">
          <thead><tr><th>Kategori</th><th>Jumlah Usulan</th></tr></thead>
          <tbody>
            {kategoriUnik.map((k) => (
              <tr key={k}><td>{k}</td><td>{usulan.filter((u) => (u.kategori || '-') === k).length}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 style={{ marginTop: 22 }}>Seluruh Usulan</h2>
      <div className="tabel-wrap">
        <table className="tabel tabel-kartu">
          <thead><tr><th>No. Registrasi</th><th>Pengusul</th><th>Judul / Kegiatan</th><th>Kategori</th><th>Status</th><th>Terakhir Diubah</th></tr></thead>
          <tbody>
            {pg.potong.map((u) => (
              <tr key={u.id}>
                <td data-label="No. Registrasi">{u.nomor}</td>
                <td data-label="Pengusul">{u.nama}</td>
                <td data-label="Judul / Kegiatan">{u.judul}</td>
                <td data-label="Kategori">{u.kategori || '-'}</td>
                <td data-label="Status"><StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} /></td>
                <td data-label="Terakhir Diubah">{formatTanggalId(String(u.diubah).slice(0, 10))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginasi pg={pg} satuan="usulan" />
    </div>
  )
}
