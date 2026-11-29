import { STATUS_USULAN } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'

// Rekapitulasi untuk Tim Publikasi Ilmiah dan Ketua P3M: jumlah usulan per
// status dan per kategori, serta tabel seluruh usulan (tanpa draft).
function unduhCsv(usulan) {
  const sel = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const baris = [['Nomor Registrasi', 'Tanggal Dibuat', 'Pengusul', 'Email', 'Kategori', 'Judul / Kegiatan', 'Status', 'Disetujui Ketua', 'Nomor SK', 'Nominal Bantuan (Rp)']]
  for (const u of usulan) {
    baris.push([u.nomor, String(u.dibuat).slice(0, 10), u.nama, u.email, u.kategori || '-', u.judul,
      STATUS_USULAN.find((s) => s.id === u.status)?.label || u.status,
      u.disetujuiKetua ? 'Ya' : 'Tidak', u.sk?.nomor || '', u.sk?.nominal || ''])
  }
  const blob = new Blob(['\ufeff' + baris.map((b) => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'Rekap_Usulan_TERBIT_2026.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

function cetakRekap(usulan) {
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')
  const total = usulan.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const isi = usulan.map((u, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(u.nomor) + '</td><td>' + esc(u.nama) + '</td><td>' + esc(u.judul) + '</td><td>' + esc(u.kategori || '-') + '</td><td>' + esc(STATUS_USULAN.find((s) => s.id === u.status)?.label || u.status) + '</td><td style="text-align:right">' + (u.sk?.nominal ? rp(u.sk.nominal) : '-') + '</td></tr>').join('')
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>Rekap Usulan — TERBIT P3M POLNES</title><style>body{font-family:Arial,sans-serif;font-size:12px;color:#111}h1{font-size:16px;margin:2px 0}table{border-collapse:collapse;width:100%;margin-top:10px}th,td{border:1px solid #999;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eee}tfoot td{font-weight:bold}</style></head><body>'
    + '<p style="margin:0">POLITEKNIK NEGERI SAMARINDA — P3M</p><h1>Rekap Seluruh Usulan Bantuan Publikasi Ilmiah 2026</h1>'
    + '<p style="margin:0">Dicetak dari TERBIT pada ' + new Date().toLocaleDateString('id-ID') + ' · ' + usulan.length + ' usulan (draft tidak termasuk)</p>'
    + '<table><thead><tr><th>No</th><th>No. Registrasi</th><th>Pengusul</th><th>Judul / Kegiatan</th><th>Kategori</th><th>Status</th><th>Nominal SK</th></tr></thead><tbody>' + isi + '</tbody>'
    + '<tfoot><tr><td colspan="6">Total nominal SK terbit</td><td style="text-align:right">' + rp(total) + '</td></tr></tfoot></table></body></html>'
  const ifr = document.createElement('iframe')
  ifr.style.display = 'none'
  ifr.srcdoc = html
  document.body.appendChild(ifr)
  ifr.onload = () => { setTimeout(() => { ifr.contentWindow.focus(); ifr.contentWindow.print(); setTimeout(() => ifr.remove(), 60000) }, 250) }
}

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
      <div className="aksi-row">
        <button type="button" className="btn primer" onClick={() => cetakRekap(usulan)}>Cetak Rekap</button>
        <button type="button" className="btn sekunder" onClick={() => unduhCsv(usulan)}>Ekspor CSV</button>
      </div>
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
                <td data-label="No. Registrasi"><span className="nowrap">{u.nomor}</span></td>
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
