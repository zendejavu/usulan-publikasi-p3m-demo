import { JENIS_BANTUAN, jenisBantuanDariUsulan } from '../services/anggaranService.js'

// Bilah pencarian + filter bersama untuk daftar usulan (Verifikasi
// Tim Publikasi Ilmiah dan Persetujuan Ketua P3M): pencarian teks
// bebas, Filter Tahun (tahun masuk usulan) dan Filter Jenis Bantuan
// (delapan jenis yang sama dengan Anggaran/Rekap). Jumlah pada tiap
// pilihan dihitung dari daftar dasar halaman pemanggil.
export function tahunUsulan(u) {
  const m = String(u?.dibuat || '').match(/^(\d{4})/)
  return m ? m[1] : ''
}

export function saringUsulan(daftar, { cari = '', tahun = 'semua', jenis = 'semua' } = {}) {
  const kata = cari.trim().toLowerCase()
  return daftar.filter((u) => {
    if (tahun !== 'semua' && tahunUsulan(u) !== tahun) return false
    if (jenis !== 'semua' && (jenisBantuanDariUsulan(u) || '__lainnya') !== jenis) return false
    if (!kata) return true
    const teks = [u.nomor, u.nama, u.email, u.judul, u.kategori].filter(Boolean).join(' ').toLowerCase()
    return kata.split(/\s+/).every((k) => teks.includes(k))
  })
}

export default function FilterUsulan({ daftar, cari, setCari, tahun, setTahun, jenis, setJenis, jumlahTampil, labelCari }) {
  const tahunList = [...new Set(daftar.map(tahunUsulan).filter(Boolean))].sort().reverse()
  const hitungTahun = (t) => daftar.filter((u) => tahunUsulan(u) === t).length
  const hitungJenis = (id) => daftar.filter((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === id).length
  const takTerklasifikasi = hitungJenis('__lainnya')
  const aktif = cari.trim() !== '' || tahun !== 'semua' || jenis !== 'semua'
  function aturUlang() { setCari(''); setTahun('semua'); setJenis('semua') }
  return (
    <div className="filter-usulan" role="search">
      <div className="field filter-usulan-cari">
        <label htmlFor="filter-usulan-cari">Pencarian</label>
        <input id="filter-usulan-cari" type="text" value={cari} onChange={(e) => setCari(e.target.value)}
          placeholder={labelCari || 'Cari nomor, nama pengusul, email, atau judul…'} />
      </div>
      <div className="field">
        <label htmlFor="filter-usulan-tahun">Filter Tahun</label>
        <select id="filter-usulan-tahun" value={tahun} onChange={(e) => setTahun(e.target.value)}>
          <option value="semua">Semua Tahun ({daftar.length})</option>
          {tahunList.map((t) => <option key={t} value={t}>{t} ({hitungTahun(t)})</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="filter-usulan-jenis">Filter Jenis Bantuan</label>
        <select id="filter-usulan-jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
          <option value="semua">Semua Jenis Bantuan ({daftar.length})</option>
          {JENIS_BANTUAN.map((j) => <option key={j.id} value={j.id}>{j.label} ({hitungJenis(j.id)})</option>)}
          {takTerklasifikasi > 0 && <option value="__lainnya">Tidak Terklasifikasi ({takTerklasifikasi})</option>}
        </select>
      </div>
      <div className="filter-usulan-status" aria-live="polite">
        <span>Menampilkan <strong>{jumlahTampil}</strong> dari {daftar.length} usulan</span>
        {aktif && <button type="button" className="btn sekunder kecil" onClick={aturUlang}>Atur Ulang Filter</button>}
      </div>
    </div>
  )
}
