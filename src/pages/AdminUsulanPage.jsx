import { useMemo, useState } from 'react'
import { statusInfo } from '../data/akses.js'
import { ubahStatusUsulan, tandaiDiperiksa } from '../services/usulanService.js'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Kosong from '../components/Kosong.jsx'
import { DAFTAR_JURUSAN, JURUSAN_PRODI } from '../data/jurusanProdi.js'
import TombolIkon from '../components/TombolIkon.jsx'
import { ambilBesaran } from '../services/anggaranService.js'

// =============================================================
// PORTAL ADMIN — Halaman 1: Dashboard & Daftar Usulan
// KPI ringkas, quick status tabs, filter multi-kriteria (cari nama/
// judul/DOI, tahun, jurusan/unit, kategori & klaim indeksasi sesuai
// skema Jurnal/OJS/Buku/Seminar), tabel antrean multi-select dengan
// floating bulk action bar, dan tombol Periksa menuju workspace
// split-screen. Tema "Structured Operational Clarity": canvas slate
// #F1F5F9, kartu putih hairline, hijau emerald Green Tech #065F46, lencana status pil
// lembut semantik (lihat kelas .pa-pill di index.css).
// =============================================================

export function klaimIndeksasi(u) {
  const d = u.data || {}
  if (u.kategoriId === 'jurnal') {
    const m = String(d.peringkatJurnal || '').match(/(Scopus Q\d|Sinta \d|DOAJ)/)
    return m ? m[1] : (d.peringkatJurnal || '-')
  }
  if (u.kategoriId === 'ojs') return d.akreditasiOjs || 'Pengelola OJS'
  if (u.kategoriId === 'buku') return d.jenisBuku || 'Buku'
  if (u.kategoriId === 'seminar') return d.tingkatSeminar || 'Seminar'
  return '-'
}

// Estimasi nominal dari klaim — memakai plafon SK 046/2026 ditambah
// ketetapan Arsan 2 Des 2026 (Scopus Q4, Sinta 1, Sinta 6). Klaim
// Pengelola OJS belum memakai besaran tetap sehingga menghasilkan
// null dan tidak dijumlahkan.
export function estimasiNominal(u) {
  const d = u.data || {}
  const besaran = ambilBesaran()
  if (u.kategoriId === 'jurnal') {
    const p = String(d.peringkatJurnal || '')
    const kode = /Q1/.test(p) ? 'Q1' : /Q2/.test(p) ? 'Q2' : /Q3/.test(p) ? 'Q3'
      : /Q4/.test(p) ? 'Q4'
      : /Sinta 1/.test(p) ? 'Sinta 1' : /Sinta 2/.test(p) ? 'Sinta 2' : /Sinta 3/.test(p) ? 'Sinta 3'
      : /Sinta 4/.test(p) ? 'Sinta 4' : /Sinta 5/.test(p) ? 'Sinta 5'
      : /Sinta 6/.test(p) ? 'Sinta 6' : null
    return kode ? (besaran.jurnal[kode] ?? null) : null
  }
  if (u.kategoriId === 'buku') {
    return d.jenisBuku ? (besaran.buku[d.jenisBuku] ?? null) : null
  }
  if (u.kategoriId === 'seminar') {
    const n = parseInt(String(d.biayaPendaftaran || '').replace(/\D/g, ''), 10)
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
}
export const formatRp = (n) => 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

const OPSI_INDEKSASI = [
  ['', 'Semua Kategori & Indeksasi'],
  ['q1', 'Scopus Q1'], ['q2', 'Scopus Q2'], ['q3', 'Scopus Q3'], ['q4', 'Scopus Q4'],
  ['sinta1', 'Sinta 1'], ['sinta2', 'Sinta 2'], ['sinta3', 'Sinta 3'],
  ['sinta4', 'Sinta 4'], ['sinta5', 'Sinta 5'], ['sinta6', 'Sinta 6'],
  ['ojs', 'Jurnal - Pengelola OJS'],
  ['buku', 'Buku'],
  ['prosiding-nasional', 'Prosiding Nasional'],
  ['prosiding-internasional', 'Prosiding Internasional'],
]
function cocokIndeksasi(u, kunci) {
  if (!kunci) return true
  const d = u.data || {}
  const peringkat = String(d.peringkatJurnal || '')
  if (/^q\d$/.test(kunci)) return u.kategoriId === 'jurnal' && peringkat.includes('Scopus Q' + kunci[1])
  if (/^sinta\d$/.test(kunci)) {
    const label = 'Sinta ' + kunci[5]
    return (u.kategoriId === 'jurnal' && peringkat.includes(label)) ||
      (u.kategoriId === 'ojs' && d.akreditasiOjs === label)
  }
  if (kunci === 'ojs') return u.kategoriId === 'ojs'
  if (kunci === 'buku') return u.kategoriId === 'buku'
  if (kunci === 'prosiding-nasional') return u.kategoriId === 'seminar' && d.tingkatSeminar === 'Seminar Nasional'
  if (kunci === 'prosiding-internasional') return u.kategoriId === 'seminar' && String(d.tingkatSeminar || '').includes('Internasional')
  return true
}

const TAB_STATUS = [
  ['semua', 'Semua'], ['terkirim', 'Menunggu Verifikasi'], ['diperbaiki', 'Perlu Revisi'],
  ['diterima', 'Disetujui'], ['ditolak', 'Ditolak'],
]

export function PillStatus({ u }) {
  if (u.status === 'terkirim' && u.diperiksa) {
    return <span className="pa-pill pa-ungu" title={'Sejak ' + formatTanggalId(String(u.diperiksa.waktu).slice(0, 10))}>Sedang Diperiksa · {u.diperiksa.oleh}</span>
  }
  const kelas = { terkirim: 'pa-biru', diperbaiki: 'pa-amber', diterima: 'pa-hijau', ditolak: 'pa-merah', draft: 'pa-abu' }[u.status] || 'pa-biru'
  return (
    <>
      <span className={'pa-pill ' + kelas}>{statusInfo(u.status).label}{u.disetujuiKetua ? ' · Ketua ✓' : ''}</span>
      {u.keuangan && <span className="pa-pill pa-hijau" title={'Sudah di Keuangan' + (u.keuangan.waktu ? ' sejak ' + formatTanggalId(String(u.keuangan.waktu).slice(0, 10)) : '')}>Keuangan ✓</span>}
    </>
  )
}

// Filter Jurusan memakai nama kanonik master (DAFTAR_JURUSAN): nilai jurusan
// pada data usulan dibersihkan (gabungan "Jurusan, Prodi", huruf besar/kecil)
// lalu dipetakan ke jurusan resmi; yang tidak terpetakan masuk 'Lainnya' agar
// tetap terjangkau filter dan tidak melahirkan pilihan ganda yang semu.
const normJurusan = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
function jurusanKanonik(u) {
  const mentah = String(u?.data?.jurusan || '')
  if (!mentah.trim()) return 'Lainnya'
  const kandidat = [mentah, mentah.split(',')[0], mentah.split(' - ')[0]].map(normJurusan).filter(Boolean)
  for (const k of kandidat) for (const j of DAFTAR_JURUSAN) if (normJurusan(j) === k) return j
  const gabung = normJurusan(mentah)
  for (const j of DAFTAR_JURUSAN) if (gabung.includes(normJurusan(j))) return j
  // Lolos nama prodi: nilai data kerap berisi nama prodi (atau blok identitas
  // lengkap) — petakan lewat daftar prodi resmi jurusannya.
  for (const jp of JURUSAN_PRODI) {
    for (const p of jp.prodi) {
      const np = normJurusan(p.replace(/^(D3|D4|S2 Terapan)\s*-\s*/i, ''))
      if (np.length >= 6 && gabung.includes(np)) return jp.jurusan
    }
  }
  if (gabung.includes('kpnk')) return 'Kemaritiman'
  if (kandidat.includes('pemasaran')) return 'Administrasi Bisnis'
  return 'Lainnya'
}

export default function AdminUsulanPage({ usulan, user, onPeriksa, onSegar }) {
  const [tab, setTab] = useState('semua')
  const [cari, setCari] = useState('')
  const [tahun, setTahun] = useState('')
  const [unit, setUnit] = useState('')
  const [indeksasi, setIndeksasi] = useState('')
  const [pilihan, setPilihan] = useState(() => new Set())
  const [statusMassal, setStatusMassal] = useState('diterima')

  const daftarTahun = useMemo(() => [...new Set(usulan.map((u) => String(u.dibuat || '').slice(0, 4)).filter(Boolean))].sort().reverse(), [usulan])
  const daftarUnit = useMemo(() => {
    const ada = new Set(usulan.map((u) => jurusanKanonik(u)))
    return [...DAFTAR_JURUSAN.filter((j) => ada.has(j)), ...(ada.has('Lainnya') ? ['Lainnya'] : [])]
  }, [usulan])

  const kpi = useMemo(() => {
    const total = usulan.length
    const menunggu = usulan.filter((u) => u.status === 'terkirim')
    const revisi = usulan.filter((u) => u.status === 'diperbaiki').length
    const disetujui = usulan.filter((u) => u.status === 'diterima')
    const estimasi = disetujui.reduce((s, u) => s + (estimasiNominal(u) || 0), 0)
    const tertua = menunggu.length ? menunggu.map((u) => u.dibuat).sort()[0] : null
    return { total, menunggu: menunggu.length, revisi, disetujui: disetujui.length, estimasi, tertua }
  }, [usulan])

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return usulan.filter((u) => {
      if (tab !== 'semua' && u.status !== tab) return false
      if (tahun && !String(u.dibuat || '').startsWith(tahun)) return false
      if (unit && jurusanKanonik(u) !== unit) return false
      if (!cocokIndeksasi(u, indeksasi)) return false
      if (q) {
        const gabung = [u.judul, u.nama, u.email, u.data?.doi, u.nomor].join(' ').toLowerCase()
        if (!gabung.includes(q)) return false
      }
      return true
    })
  }, [usulan, tab, tahun, unit, indeksasi, cari])

  const pg = usePaginasi(tampil, { awal: 10, kunciReset: [tab, cari, tahun, unit, indeksasi].join('|') })

  const semuaTerpilih = tampil.length > 0 && tampil.every((u) => pilihan.has(u.id))
  function toggle(id) {
    setPilihan((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })
  }
  function toggleSemua() {
    setPilihan((p) => {
      const n = new Set(p)
      if (semuaTerpilih) tampil.forEach((u) => n.delete(u.id))
      else tampil.forEach((u) => n.add(u.id))
      return n
    })
  }
  const daftarTerpilih = usulan.filter((u) => pilihan.has(u.id))

  function tandaiMassal() {
    daftarTerpilih.forEach((u) => { if (u.status === 'terkirim') tandaiDiperiksa(u.id, user.nama) })
    onSegar && onSegar()
    toastSukses(daftarTerpilih.length + ' usulan ditandai sedang diperiksa oleh ' + user.nama + '.')
    setPilihan(new Set())
  }
  function ubahStatusMassal() {
    daftarTerpilih.forEach((u) => ubahStatusUsulan(u.id, statusMassal, '', user.nama))
    onSegar && onSegar()
    toastSukses(daftarTerpilih.length + ' usulan diubah statusnya menjadi "' + statusInfo(statusMassal).label + '".')
    setPilihan(new Set())
  }
  function eksporCsv() {
    const kepala = ['Nomor Registrasi', 'Judul', 'Pengusul', 'Email', 'Jurusan', 'Kategori', 'Klaim Indeksasi', 'DOI', 'Tanggal Masuk', 'Status', 'Estimasi Nominal']
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    const baris = daftarTerpilih.map((u) => [u.nomor, u.judul, u.nama, u.email, u.data?.jurusan || '', u.kategori, klaimIndeksasi(u), u.data?.doi || '', String(u.dibuat || '').slice(0, 10), statusInfo(u.status).label, estimasiNominal(u) ?? ''].map(esc).join(','))
    const blob = new Blob([[kepala.map(esc).join(','), ...baris].join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'antrean-usulan-p3m.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    toastSukses(daftarTerpilih.length + ' usulan diekspor ke antrean-usulan-p3m.csv.')
  }

  return (
    <div className="pa-wrap">
      <div className="pa-head">
        <div>
          <h1>Semua Usulan</h1>
          <p className="lead">Portal Tim Publikasi Ilmiah — pantau antrean, saring, lalu periksa usulan pada workspace split-screen.</p>
        </div>
      </div>

      <div className="pa-kpi">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Total Usulan Masuk</span>
          <strong>{kpi.total} Usulan</strong>
          <small>Seluruh kategori: Jurnal, Pengelola OJS, Buku, Seminar</small>
        </div>
        <div className="pa-kpi-card pa-kpi-waspada">
          <span className="pa-kpi-label">Menunggu Verifikasi</span>
          <strong>{kpi.menunggu} Antrean</strong>
          <small>{kpi.tertua ? 'Antrean tertua masuk ' + formatTanggalId(String(kpi.tertua).slice(0, 10)) : 'Tidak ada antrean menunggu'}</small>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Perlu Revisi Pengusul</span>
          <strong>{kpi.revisi} Usulan</strong>
          <small>Dikembalikan ke pengusul untuk diperbaiki</small>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Disetujui / Terverifikasi</span>
          <strong>{kpi.disetujui} Usulan</strong>
          <small>Estimasi insentif terakumulasi {formatRp(kpi.estimasi)} (klaim berperingkat terverifikasi)</small>
        </div>
      </div>

      <div className="pa-tabs" role="tablist" aria-label="Filter status cepat">
        {TAB_STATUS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={'pa-tab' + (tab === id ? ' aktif' : '')} onClick={() => setTab(id)}>
            {label}
            <span className="pa-tab-angka">{id === 'semua' ? usulan.length : usulan.filter((u) => u.status === id).length}</span>
          </button>
        ))}
      </div>

      <div className="pa-toolbar">
        <input type="search" className="pa-cari" placeholder="Cari nama dosen, judul karya, atau DOI..."
          value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Pencarian usulan" />
        <select value={tahun} onChange={(e) => setTahun(e.target.value)} aria-label="Filter tahun">
          <option value="">Semua Tahun</option>
          {daftarTahun.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Filter jurusan / unit">
          <option value="">Semua Jurusan / Unit</option>
          {daftarUnit.map((j) => <option key={j} value={j}>{j}</option>)}
        </select>
        <select value={indeksasi} onChange={(e) => setIndeksasi(e.target.value)} aria-label="Filter kategori dan indeksasi">
          {OPSI_INDEKSASI.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      <div className="pa-tabel-bungkus">
        <table className="pa-tabel">
          <thead>
            <tr>
              <th className="pa-cek"><input type="checkbox" checked={semuaTerpilih} onChange={toggleSemua} aria-label="Pilih semua baris tampil" /></th>
              <th>Judul Karya & DOI</th>
              <th>Pengusul & Jurusan</th>
              <th>Kategori & Klaim Indeksasi</th>
              <th>Tanggal Masuk</th>
              <th>Status</th>
              <th className="pa-aksi">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {pg.potong.map((u) => (
              <tr key={u.id} className={pilihan.has(u.id) ? 'terpilih' : ''}>
                <td className="pa-cek tanpa-label"><input type="checkbox" checked={pilihan.has(u.id)} onChange={() => toggle(u.id)} aria-label={'Pilih usulan ' + u.nomor} /></td>
                <td data-label="Judul & DOI">
                  <strong className="pa-judul">{u.judul}</strong>
                  <small>{u.data?.doi ? 'DOI: ' + u.data.doi : 'No. ' + u.nomor}</small>
                </td>
                <td data-label="Pengusul"><strong>{u.nama}</strong><small>{u.data?.jurusan || '-'}</small></td>
                <td data-label="Kategori"><strong>{u.kategori}</strong><small>Klaim: {klaimIndeksasi(u)}</small></td>
                <td data-label="Tanggal Masuk">{formatTanggalId(String(u.dibuat || '').slice(0, 10))}</td>
                <td data-label="Status"><PillStatus u={u} /></td>
                <td className="pa-aksi tanpa-label"><TombolIkon ikon="periksa" label="Periksa / Verifikasi" varian="primer" onClick={() => onPeriksa && onPeriksa(u.id)} /></td>
              </tr>
            ))}
            {tampil.length === 0 && (
              <tr><td colSpan={7} className="pa-kosong tanpa-label"><Kosong ringkas judul="Tidak ditemukan" deskripsi="Tidak ada usulan yang cocok dengan filter. Longgarkan filter atau kosongkan pencarian." /></td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="pa-ringkasan">Hasil filter: {tampil.length} dari {usulan.length} usulan{pilihan.size > 0 ? ' · ' + pilihan.size + ' dipilih' : ''}</p>
      <Paginasi pg={pg} satuan="usulan" />

      {pilihan.size > 0 && (
        <div className="pa-bulk" role="region" aria-label="Aksi massal usulan terpilih">
          <strong>{pilihan.size} usulan dipilih</strong>
          <button type="button" className="pa-bulk-link" onClick={() => setPilihan(new Set())}>Batalkan pilihan</button>
          <span className="pa-bulk-pemisah" />
          <button type="button" className="btn sekunder kecil" onClick={tandaiMassal}>Tandai Diperiksa oleh Saya</button>
          <select value={statusMassal} onChange={(e) => setStatusMassal(e.target.value)} aria-label="Status tujuan aksi massal">
            <option value="diterima">Usulan Diterima</option>
            <option value="diperbaiki">Usulan Diperbaiki</option>
            <option value="ditolak">Usulan Ditolak</option>
            <option value="terkirim">Menunggu Verifikasi</option>
          </select>
          <button type="button" className="btn sekunder kecil" onClick={ubahStatusMassal}>Ubah Status Massal</button>
          <button type="button" className="btn primer kecil" onClick={eksporCsv}>Export CSV</button>
        </div>
      )}
    </div>
  )
}
