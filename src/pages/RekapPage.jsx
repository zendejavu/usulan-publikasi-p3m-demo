import { Fragment, useState } from 'react'
import { STATUS_USULAN } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import Ikon from '../components/Ikon.jsx'
import Kosong from '../components/Kosong.jsx'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import { JENIS_BANTUAN, jenisBantuanDariUsulan } from '../services/anggaranService.js'

// Label kategori kanonik per kategoriId (data lama memakai label berbeda
// untuk kategori yang sama, mis. 'Jurnal' vs 'Jurnal - Penulis Artikel').
const LABEL_KATEGORI = { jurnal: 'Jurnal - Penulis Artikel', buku: 'Buku Ber-ISBN', seminar: 'Seminar / Prosiding', ojs: 'Penerbitan Jurnal OJS' }
const labelKategori = (u) => LABEL_KATEGORI[u.kategoriId] || u.kategori || '-'

function subKategori(u) {
  const d = u.data || {}
  if (u.kategoriId === 'jurnal') {
    const j = jenisBantuanDariUsulan(u)
    if (j === 'jurnal-internasional') return 'Publikasi Jurnal Internasional Bereputasi'
    if (j === 'jurnal-nasional') return 'Publikasi Jurnal Nasional Terakreditasi'
    return 'Belum Terklasifikasi'
  }
  if (u.kategoriId === 'buku') {
    const j = String(d.jenisBuku || '')
    if (/ajar/i.test(j)) return 'Buku Ajar'
    if (/referen/i.test(j)) return 'Buku Referensi'
    if (/monograf/i.test(j)) return 'Buku Monograf'
    return 'Belum Terklasifikasi'
  }
  if (u.kategoriId === 'seminar') return /internasional/i.test(String(d.tingkatSeminar || '')) ? 'Seminar Internasional' : 'Seminar Nasional'
  if (u.kategoriId === 'ojs') {
    const a = String(d.akreditasiOjs || '')
    return a && !/belum/i.test(a) ? 'Jurnal Nasional Terakreditasi Sinta' : 'Jurnal Nasional Non Akreditasi Sinta'
  }
  return 'Belum Terklasifikasi'
}

const HIERARKI_KATEGORI = [
  { id: 'jurnal', label: 'Jurnal - Penulis Artikel', sub: ['Publikasi Jurnal Internasional Bereputasi', 'Publikasi Jurnal Nasional Terakreditasi'] },
  { id: 'buku', label: 'Buku Ber-ISBN', sub: ['Buku Ajar', 'Buku Referensi', 'Buku Monograf'] },
  { id: 'seminar', label: 'Seminar / Prosiding', sub: ['Seminar Internasional', 'Seminar Nasional'] },
  { id: 'ojs', label: 'Penerbitan Jurnal OJS', sub: ['Jurnal Nasional Terakreditasi Sinta', 'Jurnal Nasional Non Akreditasi Sinta'] },
]

// Rekapitulasi untuk Tim Publikasi Ilmiah dan Ketua P3M: jumlah usulan per
// status dan per kategori, serta tabel seluruh usulan (tanpa draft) dengan
// filter jenis bantuan, terbitan SK (status + batch SK), status, dan
// pencarian. Cetak Rekap dan Ekspor CSV mengikuti filter yang aktif.
const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

function unduhCsv(usulan) {
  const sel = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const baris = [['Nomor Registrasi', 'Tanggal Dibuat', 'Pengusul', 'Email', 'Kategori', 'Jenis Bantuan', 'Judul / Kegiatan', 'Status', 'Disetujui Ketua', 'Nomor SK', 'Batch SK', 'Tanggal SK', 'Nominal Bantuan (Rp)', 'Tanggal Keuangan']]
  for (const u of usulan) {
    baris.push([u.nomor, String(u.dibuat).slice(0, 10), u.nama, u.email, labelKategori(u),
      JENIS_BANTUAN.find((j) => j.id === jenisBantuanDariUsulan(u))?.label || '-', u.judul,
      STATUS_USULAN.find((s) => s.id === u.status)?.label || u.status,
      u.disetujuiKetua ? 'Ya' : 'Tidak', u.sk?.nomor || '', u.sk?.batch || '', u.sk?.tanggal || '', u.sk?.nominal || '', u.keuangan?.waktu ? String(u.keuangan.waktu).slice(0, 10) : ''])
  }
  const blob = new Blob(['\ufeff' + baris.map((b) => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'Rekap_Usulan_TERBIT_2026.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

function cetakRekap(usulan, keteranganFilter) {
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const total = usulan.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const isi = usulan.map((u, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(u.nomor) + '</td><td>' + esc(u.nama) + '</td><td>' + esc(u.judul) + '</td><td>' + esc(u.kategori || '-') + '</td><td>' + esc(STATUS_USULAN.find((s) => s.id === u.status)?.label || u.status) + '</td><td>' + esc(u.sk?.nomor || '-') + '</td><td>' + esc(u.sk?.tanggal ? formatTanggalId(u.sk.tanggal) : '-') + '</td><td style="text-align:right">' + (u.sk?.nominal ? rp(u.sk.nominal) : '-') + '</td><td>' + esc(u.keuangan?.waktu ? formatTanggalId(String(u.keuangan.waktu).slice(0, 10)) : '-') + '</td></tr>').join('')
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>Rekap Usulan — TERBIT P3M POLNES</title><style>body{font-family:Arial,sans-serif;font-size:12px;color:#111}h1{font-size:16px;margin:2px 0}table{border-collapse:collapse;width:100%;margin-top:10px}th,td{border:1px solid #999;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eee}tfoot td{font-weight:bold}</style></head><body>'
    + '<p style="margin:0">POLITEKNIK NEGERI SAMARINDA — P3M</p><h1>Rekap Seluruh Usulan Bantuan Publikasi Ilmiah 2026</h1>'
    + '<p style="margin:0">Dicetak dari TERBIT pada ' + new Date().toLocaleDateString('id-ID') + ' · ' + usulan.length + ' usulan (draft tidak termasuk)' + (keteranganFilter ? ' · Filter: ' + esc(keteranganFilter) : '') + '</p>'
    + '<table><thead><tr><th>No</th><th>No. Registrasi</th><th>Pengusul</th><th>Judul / Kegiatan</th><th>Kategori</th><th>Status</th><th>Nomor SK</th><th>Tanggal SK</th><th>Nominal SK</th><th>Keuangan</th></tr></thead><tbody>' + isi + '</tbody>'
    + '<tfoot><tr><td colspan="9">Total nominal SK terbit</td><td style="text-align:right">' + rp(total) + '</td></tr></tfoot></table></body></html>'
  const ifr = document.createElement('iframe')
  ifr.style.display = 'none'
  ifr.srcdoc = html
  document.body.appendChild(ifr)
  ifr.onload = () => { setTimeout(() => { ifr.contentWindow.focus(); ifr.contentWindow.print(); setTimeout(() => ifr.remove(), 60000) }, 250) }
}

export default function RekapPage({ usulan }) {
  const [cari, setCari] = useState('')
  const [jenisId, setJenisId] = useState('')
  const [statusSk, setStatusSk] = useState('')
  const [batchSk, setBatchSk] = useState('')
  const [status, setStatus] = useState('')
  const [katBuka, setKatBuka] = useState(() => new Set([HIERARKI_KATEGORI[0].id]))

  const perStatus = STATUS_USULAN.map((s) => ({
    ...s, jumlah: usulan.filter((u) => u.status === s.id).length,
  }))
  const daftarBatch = [...new Set(usulan.map((u) => u.sk?.batch).filter(Boolean))].sort()
  const jumlahPerJenis = {}
  for (const u of usulan) {
    const j = jenisBantuanDariUsulan(u) || '__lainnya'
    jumlahPerJenis[j] = (jumlahPerJenis[j] || 0) + 1
  }
  const adaTakTerklasifikasi = usulan.some((u) => !jenisBantuanDariUsulan(u))

  const tersaring = usulan.filter((u) => {
    if (status && u.status !== status) return false
    if (statusSk === 'sudah' && !u.sk) return false
    if (statusSk === 'belum' && u.sk) return false
    if (batchSk && (u.sk?.batch || '') !== batchSk) return false
    if (jenisId) {
      const j = jenisBantuanDariUsulan(u)
      if (jenisId === '__lainnya' ? j !== null : j !== jenisId) return false
    }
    if (cari) {
      const q = cari.toLowerCase()
      const cocok = [u.nomor, u.nama, u.judul, u.email].some((v) => String(v || '').toLowerCase().includes(q))
      if (!cocok) return false
    }
    return true
  })
  const totalNominalFilter = tersaring.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const adaFilter = Boolean(cari || jenisId || statusSk || batchSk || status)
  const resetFilter = () => { setCari(''); setJenisId(''); setStatusSk(''); setBatchSk(''); setStatus('') }
  const keteranganFilter = [
    jenisId ? (jenisId === '__lainnya' ? 'Jenis: Tidak Terklasifikasi' : 'Jenis: ' + (JENIS_BANTUAN.find((j) => j.id === jenisId)?.label || jenisId)) : '',
    statusSk ? (statusSk === 'sudah' ? 'SK: Sudah Terbit' : 'SK: Belum Terbit') : '',
    batchSk ? 'Batch: ' + batchSk : '',
    status ? 'Status: ' + (STATUS_USULAN.find((s) => s.id === status)?.label || status) : '',
    cari ? 'Cari: ' + cari : '',
  ].filter(Boolean).join('; ')

  const statKategori = (baris) => ({ jumlah: baris.length, sk: baris.filter((u) => u.sk).length, nominal: baris.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0) })
  const dataKategori = HIERARKI_KATEGORI.map((h) => {
    const grup = usulan.filter((u) => u.kategoriId === h.id)
    if (grup.length === 0) return null
    const subs = [...h.sub, 'Belum Terklasifikasi']
      .map((nama) => ({ nama, ...statKategori(grup.filter((u) => subKategori(u) === nama)) }))
      .filter((s) => s.jumlah > 0)
    return { id: h.id, label: h.label, total: statKategori(grup), subs }
  }).filter(Boolean)
  const alihKat = (id) => setKatBuka((s) => { const b = new Set(s); if (b.has(id)) b.delete(id); else b.add(id); return b })
  const pg = usePaginasi(tersaring, { awal: 10, kunciReset: keteranganFilter })
  return (
    <div className="card">
      <h1>Rekapitulasi Usulan</h1>
      <p className="lead">Ringkasan seluruh usulan Bantuan Publikasi Ilmiah Tahun 2026 (draft pengusul tidak termasuk).</p>
      <div className="aksi-row">
        <button type="button" className="btn primer" onClick={() => cetakRekap(tersaring, keteranganFilter)}><Ikon nama="cetak" /> Cetak Rekap</button>
        <button type="button" className="btn sekunder" onClick={() => unduhCsv(tersaring)}><Ikon nama="unduh" /> Ekspor CSV</button>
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
      <div className="tabel-wrap rekap-kat-wrap">
        <table className="tabel">
          <thead><tr><th>Kategori</th><th>Jumlah Usulan</th><th>SK Terbit</th><th>Total Nominal SK</th></tr></thead>
          <tbody>
            {HIERARKI_KATEGORI.map((h) => {
              const grup = usulan.filter((u) => u.kategoriId === h.id)
              if (grup.length === 0) return null
              const stat = (baris) => ({ jumlah: baris.length, sk: baris.filter((u) => u.sk).length, nominal: baris.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0) })
              const total = stat(grup)
              const subs = [...h.sub, 'Belum Terklasifikasi']
                .map((nama) => ({ nama, baris: grup.filter((u) => subKategori(u) === nama) }))
                .filter((s) => s.baris.length > 0)
              return (
                <Fragment key={h.id}>
                  <tr className="rekap-kat-induk"><td>{h.label}</td><td>{total.jumlah}</td><td>{total.sk}</td><td>{rp(total.nominal)}</td></tr>
                  {subs.map((s, i) => {
                    const st = stat(s.baris)
                    return <tr key={s.nama} className="rekap-sub"><td>{String.fromCharCode(97 + i)}. {s.nama}</td><td>{st.jumlah}</td><td>{st.sk}</td><td>{rp(st.nominal)}</td></tr>
                  })}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="rekap-akordeon">
        {dataKategori.map((g) => {
          const bukaKat = katBuka.has(g.id)
          return (
            <div key={g.id} className="rak-item">
              <button type="button" className="rak-head" aria-expanded={bukaKat} onClick={() => alihKat(g.id)}>
                <span className="rak-label">{g.label}</span>
                <span className="rak-jumlah">{g.total.jumlah} usulan</span>
                <span className="rak-panah">{bukaKat ? '\u25B4' : '\u25BE'}</span>
              </button>
              {bukaKat && (
                <div className="rak-isi">
                  <div className="rak-total"><span>SK Terbit: <strong>{g.total.sk}</strong></span><span>Total Nominal SK: <strong>{rp(g.total.nominal)}</strong></span></div>
                  {g.subs.map((s, i) => (
                    <div key={s.nama} className="rak-sub">
                      <span className="rak-sub-nama">{String.fromCharCode(97 + i)}. {s.nama}</span>
                      <span className="rak-sub-stat">{s.jumlah} usulan · {s.sk} SK · {rp(s.nominal)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <h2 style={{ marginTop: 22 }}>Seluruh Usulan</h2>
      <div className="pa-tabs" role="tablist" aria-label="Jenis bantuan">
        <button type="button" role="tab" aria-selected={jenisId === ''}
          className={'pa-tab' + (jenisId === '' ? ' aktif' : '')}
          onClick={() => setJenisId('')}>
          Semua Jenis <span className="pa-tab-angka">{usulan.length}</span>
        </button>
        {JENIS_BANTUAN.map((j) => (
          <button key={j.id} type="button" role="tab" aria-selected={jenisId === j.id}
            className={'pa-tab' + (jenisId === j.id ? ' aktif' : '')}
            onClick={() => setJenisId(j.id)}>
            {j.label} <span className="pa-tab-angka">{jumlahPerJenis[j.id] || 0}</span>
          </button>
        ))}
        {adaTakTerklasifikasi && (
          <button type="button" role="tab" aria-selected={jenisId === '__lainnya'}
            className={'pa-tab' + (jenisId === '__lainnya' ? ' aktif' : '')}
            onClick={() => setJenisId('__lainnya')}>
            Tidak Terklasifikasi <span className="pa-tab-angka">{jumlahPerJenis.__lainnya || 0}</span>
          </button>
        )}
      </div>
      <div className="rekap-filter">
        <input type="search" value={cari} onChange={(e) => setCari(e.target.value)}
          placeholder="Cari nomor registrasi, pengusul, atau judul…" aria-label="Cari pada rekap" />
        <select value={statusSk} onChange={(e) => setStatusSk(e.target.value)} aria-label="Filter terbitan SK">
          <option value="">Semua Terbitan SK</option>
          <option value="sudah">Sudah Terbit SK</option>
          <option value="belum">Belum Terbit SK</option>
        </select>
        <select value={batchSk} onChange={(e) => setBatchSk(e.target.value)} aria-label="Filter batch SK">
          <option value="">Semua Batch SK</option>
          {daftarBatch.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status usulan">
          <option value="">Semua Status</option>
          {STATUS_USULAN.filter((s) => s.id !== 'draft').map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        {adaFilter && <button type="button" className="btn sekunder kecil" onClick={resetFilter}>Reset Filter</button>}
      </div>
      <p className="petunjuk">Menampilkan {tersaring.length} dari {usulan.length} usulan · Total nominal SK pada hasil filter: <strong>{rp(totalNominalFilter)}</strong>{adaFilter ? ' · Cetak dan Ekspor CSV mengikuti filter ini.' : ''}</p>
      <div className="tabel-wrap">
        <table className="tabel tabel-kartu">
          <thead><tr><th>No. Registrasi</th><th>Pengusul</th><th>Judul / Kegiatan</th><th>Kategori</th><th>Status</th><th>No. SK</th><th>Tanggal SK</th><th>Nominal</th><th>Keuangan</th></tr></thead>
          <tbody>
            {pg.potong.map((u) => (
              <tr key={u.id}>
                <td data-label="No. Registrasi"><span className="nowrap">{u.nomor}</span></td>
                <td data-label="Pengusul">{u.nama}</td>
                <td data-label="Judul / Kegiatan">{u.judul}</td>
                <td data-label="Kategori">{labelKategori(u)}</td>
                <td data-label="Status"><StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} /></td>
                <td data-label="No. SK" className="rekap-sk">{u.sk ? <>{u.sk.nomor || '(tanpa nomor)'}{u.sk.batch ? <small>{u.sk.batch}</small> : null}</> : '—'}</td>
                <td data-label="Tanggal SK">{u.sk?.tanggal ? formatTanggalId(u.sk.tanggal) : '—'}</td>
                <td data-label="Nominal">{u.sk?.nominal ? rp(u.sk.nominal) : '—'}</td>
                <td data-label="Keuangan">{u.keuangan?.waktu ? formatTanggalId(String(u.keuangan.waktu).slice(0, 10)) : '—'}</td>
              </tr>
            ))}
            {tersaring.length === 0 && (
              <tr><td colSpan={9} className="tanpa-label"><Kosong ringkas judul="Tidak ditemukan" deskripsi="Tidak ada usulan yang cocok dengan filter. Longgarkan filter atau kosongkan pencarian." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Paginasi pg={pg} satuan="usulan" />
    </div>
  )
}
