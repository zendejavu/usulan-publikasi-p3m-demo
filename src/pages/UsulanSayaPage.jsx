import { useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { KATEGORI } from '../data/skema.js'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import MenuTitik from '../components/MenuTitik.jsx'
import Kosong from '../components/Kosong.jsx'

// Daftar usulan milik pengusul yang sedang login, lengkap dengan
// status dan catatan P3M. Daftar ditampilkan sebagai kartu (mode
// tabel dihapus atas ketentuan UI/UX 30 Nov 2026), dicari
// berdasarkan judul, difilter berdasarkan jenis usulan (kategori)
// dan tahun usulan, serta diurutkan berdasarkan waktu
// (terbaru/terlama). Draft dan usulan berstatus Diperbaiki dapat
// dilanjutkan/diedit; semua usulan dapat dibuka detailnya.
const tahunDari = (u) => String(u.dibuat || u.diubah || '').slice(0, 4)

export default function UsulanSayaPage({ usulan, onEdit, onHapus, onDetail, statusTetap }) {
  // statusTetap dipakai menu Draft Usulan ('draft') dan Perbaiki Usulan
  // ('diperbaiki'): daftar dikunci pada satu status dengan judul dan
  // teks kosong khusus. Tanpa statusTetap, halaman adalah Usulan Saya.
  const daftarDasar = statusTetap ? usulan.filter((u) => u.status === statusTetap) : usulan
  const judulHalaman = statusTetap === 'draft' ? 'Draft Usulan' : statusTetap === 'diperbaiki' ? 'Perbaiki Usulan' : 'Usulan Saya'
  const leadHalaman = statusTetap === 'draft'
    ? 'Daftar usulan Anda yang masih berupa draft dan belum dikirim. Lanjutkan pengisiannya lalu kirim, atau hapus bila tidak diperlukan.'
    : statusTetap === 'diperbaiki'
      ? 'Daftar usulan Anda yang dikembalikan Tim Publikasi Ilmiah untuk diperbaiki. Perhatikan catatan P3M pada tiap usulan, perbaiki, lalu kirim ulang.'
      : 'Seluruh usulan Bantuan Publikasi Ilmiah yang pernah Anda buat, beserta status terakhirnya.'
  const teksKosong = statusTetap === 'draft'
    ? 'Tidak ada draft usulan. Draft akan muncul di sini setelah Anda menekan "Simpan sebagai Draft" pada formulir usulan.'
    : statusTetap === 'diperbaiki'
      ? 'Tidak ada usulan yang perlu diperbaiki saat ini.'
      : 'Belum ada usulan. Buat melalui menu Buat Usulan Baru.'
  const [cari, setCari] = useState('')
  const [jenis, setJenis] = useState('semua')
  const [tahun, setTahun] = useState('semua')
  const [urut, setUrut] = useState('terbaru')
  const tahunOpsi = useMemo(() => {
    const set = new Set(daftarDasar.map(tahunDari).filter((t) => /^\d{4}$/.test(t)))
    return [...set].sort().reverse()
  }, [daftarDasar])

  const hasil = useMemo(() => {
    const kata = cari.trim().toLowerCase()
    const tersaring = daftarDasar.filter((u) => {
      if (kata && !String(u.judul || '').toLowerCase().includes(kata)) return false
      if (jenis !== 'semua' && (u.kategoriId || u.data?.kategoriId) !== jenis) return false
      if (tahun !== 'semua' && tahunDari(u) !== tahun) return false
      return true
    })
    const arah = urut === 'terlama' ? 1 : -1
    return tersaring.sort((a, b) =>
      arah * String(a.dibuat || a.diubah || '').localeCompare(String(b.dibuat || b.diubah || '')))
  }, [daftarDasar, cari, jenis, tahun, urut])

  const pg = usePaginasi(hasil, { awal: 10, kunciReset: [cari, jenis, tahun, urut, statusTetap || ''].join('|') })

  const adaFilter = cari.trim() !== '' || jenis !== 'semua' || tahun !== 'semua'
  function resetFilter() { setCari(''); setJenis('semua'); setTahun('semua') }

  async function unduhPdf(rec) {
    const [mSurat, mPdf] = await Promise.all([
      import('../data/suratPernyataan.js'),
      import('../utils/generateSuratPdf.js'),
    ])
    const surat = mSurat.bangunSurat(rec.data)
    const { blob, namaFile } = mPdf.generateSuratPdf(surat, rec.data.idDokumen || rec.id, rec.nomor)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = namaFile; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  // Tombol aksi pada kartu: dirender selebar kartu dengan teks
  // rata tengah melalui kelas .aksi-kartu pada wadahnya.
  const aksiUntuk = (u) => {
    const utama = u.status === 'draft' ? (
      <button type="button" className="btn primer kecil" onClick={() => onEdit(u)}>Lanjutkan Draft</button>
    ) : u.status === 'diperbaiki' ? (
      <button type="button" className="btn primer kecil" onClick={() => onEdit(u)}>Perbaiki &amp; Kirim Ulang</button>
    ) : (
      <button type="button" className="btn sekunder kecil" onClick={() => onDetail(u)}>Lihat Detail</button>
    )
    const lain = []
    if (u.status === 'draft' || u.status === 'diperbaiki') {
      lain.push({ label: 'Lihat Detail', onKlik: () => onDetail(u) })
    }
    if (u.status !== 'draft') {
      lain.push({ label: 'Unduh Surat Pernyataan (PDF)', onKlik: () => unduhPdf(u) })
    }
    if (u.status === 'draft') {
      lain.push({ label: 'Hapus Draft', bahaya: true, onKlik: () => { if (window.confirm('Hapus draft ini?')) onHapus(u.id) } })
    }
    return (
      <>
        {utama}
        <MenuTitik item={lain} labelTombol="Aksi Lainnya" />
      </>
    )
  }

  return (
    <div className="card">
      <h1>{judulHalaman}</h1>
      <p className="lead">{leadHalaman}</p>

      {daftarDasar.length === 0 ? (
        <Kosong judul={statusTetap === 'draft' ? 'Belum ada draft' : statusTetap === 'diperbaiki' ? 'Tidak ada usulan yang perlu diperbaiki' : 'Belum ada usulan'} deskripsi={teksKosong} />
      ) : (
        <>
          <div className="us-toolbar">
            <input type="search" className="us-cari" value={cari} onChange={(e) => setCari(e.target.value)}
              placeholder="Cari berdasarkan judul usulan…" aria-label="Cari berdasarkan judul usulan" />
            <select value={jenis} onChange={(e) => setJenis(e.target.value)} aria-label="Filter jenis usulan">
              <option value="semua">Semua Jenis Usulan</option>
              {KATEGORI.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
            <select value={tahun} onChange={(e) => setTahun(e.target.value)} aria-label="Filter tahun usulan">
              <option value="semua">Semua Tahun</option>
              {tahunOpsi.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={urut} onChange={(e) => setUrut(e.target.value)} aria-label="Urutkan berdasarkan waktu"
              title="Mengurutkan usulan berdasarkan tanggal pembuatan, termasuk di dalam tahun yang sama">
              <option value="terbaru">Terbaru dulu</option>
              <option value="terlama">Terlama dulu</option>
            </select>
          </div>
          <p className="us-hitung">
            Menampilkan {hasil.length} dari {daftarDasar.length} usulan
            {adaFilter && (
              <> · <button type="button" className="us-reset" onClick={resetFilter}>Reset pencarian &amp; filter</button></>
            )}
          </p>

          {hasil.length === 0 ? (
            <Kosong ringkas judul="Tidak ditemukan" deskripsi="Tidak ada usulan yang cocok dengan pencarian/filter saat ini. Coba ubah kata kunci atau reset filter." />
          ) : (
            pg.potong.map((u) => (
              <div key={u.id} className="usulan-item">
                <h3>{u.judul}</h3>
                <div className="usulan-meta">
                  <span>No. Registrasi: {u.nomor}</span>
                  <span>{u.kategori || 'Kategori belum dipilih'}</span>
                  <span>Diubah {formatTanggalId(String(u.diubah).slice(0, 10))}</span>
                </div>
                <StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} />
                {u.catatan && (
                  <div className="catatan-box"><strong>Catatan P3M:</strong> {u.catatan}</div>
                )}
                <div className="aksi-row aksi-kartu">{aksiUntuk(u)}</div>
              </div>
            ))
          )}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
