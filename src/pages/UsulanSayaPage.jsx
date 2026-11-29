import { useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { KATEGORI } from '../data/skema.js'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import TombolIkon from '../components/TombolIkon.jsx'

// Daftar usulan milik pengusul yang sedang login, lengkap dengan
// status dan catatan Admin. Daftar dapat ditampilkan sebagai kartu
// atau tabel, dicari berdasarkan judul, difilter berdasarkan jenis
// usulan (kategori) dan tahun usulan, serta diurutkan berdasarkan
// waktu (terbaru/terlama). Draft dan usulan berstatus Diperbaiki
// dapat dilanjutkan/diedit; semua usulan dapat dibuka detailnya.

const KUNCI_TAMPILAN = 'p3m-usulan-saya-tampilan'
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
  const [tampilan, setTampilan] = useState(() => {
    try { return localStorage.getItem(KUNCI_TAMPILAN) === 'tabel' ? 'tabel' : 'kartu' } catch (e) { return 'kartu' }
  })

  function gantiTampilan(v) {
    setTampilan(v)
    try { localStorage.setItem(KUNCI_TAMPILAN, v) } catch (e) { /* abaikan */ }
  }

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
    const { blob, namaFile } = mPdf.generateSuratPdf(surat, rec.data.idDokumen || rec.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = namaFile; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  // pakaiIkon=true dipakai kolom Aksi pada tampilan tabel: tombol
  // menjadi ikon dengan label tooltip saat hover. Tampilan kartu
  // tetap memakai tombol teks agar konteksnya langsung terbaca.
  const aksiUntuk = (u, pakaiIkon = false) => {
    if (pakaiIkon) {
      return (
        <span className="aksi-ikon">
          <TombolIkon ikon="detail" label="Lihat Detail" onClick={() => onDetail(u)} />
          {u.status === 'draft' && (
            <>
              <TombolIkon ikon="edit" label="Lanjutkan Draft" varian="primer" onClick={() => onEdit(u)} />
              <TombolIkon ikon="hapus" label="Hapus Draft" varian="bahaya"
                onClick={() => { if (window.confirm('Hapus draft ini?')) onHapus(u.id) }} />
            </>
          )}
          {u.status === 'diperbaiki' && (
            <TombolIkon ikon="kirim" label="Perbaiki &amp; Kirim Ulang" varian="primer" onClick={() => onEdit(u)} />
          )}
          {u.status !== 'draft' && (
            <TombolIkon ikon="unduh" label="Unduh Surat Pernyataan (PDF)" onClick={() => unduhPdf(u)} />
          )}
        </span>
      )
    }
    return (
      <>
        <button type="button" className="btn sekunder kecil" onClick={() => onDetail(u)}>Lihat Detail</button>
        {u.status === 'draft' && (
          <>
            <button type="button" className="btn primer kecil" onClick={() => onEdit(u)}>Lanjutkan Draft</button>
            <button type="button" className="btn sekunder kecil"
              onClick={() => { if (window.confirm('Hapus draft ini?')) onHapus(u.id) }}>Hapus</button>
          </>
        )}
        {u.status === 'diperbaiki' && (
          <button type="button" className="btn primer kecil" onClick={() => onEdit(u)}>Perbaiki &amp; Kirim Ulang</button>
        )}
        {u.status !== 'draft' && (
          <button type="button" className="btn sekunder kecil" onClick={() => unduhPdf(u)}>Unduh Surat Pernyataan (PDF)</button>
        )}
      </>
    )
  }

  return (
    <div className="card">
      <h1>{judulHalaman}</h1>
      <p className="lead">{leadHalaman}</p>

      {daftarDasar.length === 0 ? (
        <p className="petunjuk">{teksKosong}</p>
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
            <div className="ud-seg" role="group" aria-label="Mode tampilan daftar">
              <button type="button" className={tampilan === 'kartu' ? 'aktif' : ''} onClick={() => gantiTampilan('kartu')}>Kartu</button>
              <button type="button" className={tampilan === 'tabel' ? 'aktif' : ''} onClick={() => gantiTampilan('tabel')}>Tabel</button>
            </div>
          </div>
          <p className="us-hitung">
            Menampilkan {hasil.length} dari {daftarDasar.length} usulan
            {adaFilter && (
              <> · <button type="button" className="us-reset" onClick={resetFilter}>Reset pencarian &amp; filter</button></>
            )}
          </p>

          {hasil.length === 0 ? (
            <p className="petunjuk">Tidak ada usulan yang cocok dengan pencarian/filter saat ini. Coba ubah kata kunci atau reset filter.</p>
          ) : tampilan === 'kartu' ? (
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
                <div className="aksi-row">{aksiUntuk(u)}</div>
              </div>
            ))
          ) : (
            <div className="tabel-wrap">
              <table className="tabel tabel-kartu">
                <thead>
                  <tr>
                    <th>Judul</th><th>No. Registrasi</th><th>Kategori</th>
                    <th>Tahun</th><th>Status</th><th>Terakhir Diubah</th><th className="kolom-aksi">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pg.potong.map((u) => (
                    <tr key={u.id}>
                      <td data-label="Judul">
                        <strong>{u.judul}</strong>
                        {u.catatan && <div className="catatan-box"><strong>Catatan P3M:</strong> {u.catatan}</div>}
                      </td>
                      <td data-label="No. Registrasi"><span className="nowrap">{u.nomor}</span></td>
                      <td data-label="Kategori">{u.kategori || '—'}</td>
                      <td data-label="Tahun">{tahunDari(u) || '—'}</td>
                      <td data-label="Status">
                        <StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} />
                      </td>
                      <td data-label="Terakhir Diubah">{formatTanggalId(String(u.diubah).slice(0, 10))}</td>
                      <td data-label="Aksi" className="kolom-aksi">{aksiUntuk(u, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
