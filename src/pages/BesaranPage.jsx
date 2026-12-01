import { useState } from 'react'
import { ambilBesaran, simpanBesaran, resetBesaran } from '../services/anggaranService.js'
import InputRupiah from '../components/InputRupiah.jsx'
import { toastSukses } from '../utils/toast.js'

const BARIS_JURNAL = [
  ['Q1', 'Jurnal Internasional Bereputasi Scopus Q1'],
  ['Q2', 'Jurnal Internasional Bereputasi Scopus Q2'],
  ['Q3', 'Jurnal Internasional Bereputasi Scopus Q3'],
  ['Q4', 'Jurnal Internasional Bereputasi Scopus Q4'],
  ['Sinta 1', 'Jurnal Nasional Terakreditasi Sinta 1'],
  ['Sinta 2', 'Jurnal Nasional Terakreditasi Sinta 2'],
  ['Sinta 3', 'Jurnal Nasional Terakreditasi Sinta 3'],
  ['Sinta 4', 'Jurnal Nasional Terakreditasi Sinta 4'],
  ['Sinta 5', 'Jurnal Nasional Terakreditasi Sinta 5'],
  ['Sinta 6', 'Jurnal Nasional Terakreditasi Sinta 6'],
]
const BARIS_BUKU = ['Buku Ajar', 'Buku Monograf', 'Buku Referensi']

// Menu Besaran Nilai Bantuan (khusus Tim Publikasi Ilmiah): mengatur
// besaran nilai bantuan untuk tiap jenis publikasi. Nilai yang
// tersimpan menjadi acuan estimasi nominal pada Semua Usulan dan
// Persetujuan Ketua, serta informasi plafon pada jendela pilihan
// kategori yang dilihat pengusul. Nilai awal mengikuti SK 046/2026
// ditambah ketetapan 2 Des 2026 (Scopus Q4, Sinta 1, Sinta 6, dan
// nama besaran OJS mengikuti jenis bantuan Jurnal Polnes).
export default function BesaranPage() {
  const [nilai, setNilai] = useState(() => ambilBesaran())
  const ubah = (grup, kunci, n) => setNilai((v) => ({ ...v, [grup]: { ...v[grup], [kunci]: n } }))
  const simpan = () => {
    simpanBesaran(nilai)
    toastSukses('Besaran nilai bantuan berhasil disimpan dan berlaku sebagai acuan estimasi serta informasi plafon.')
  }
  const kembalikan = () => {
    if (!window.confirm('Kembalikan seluruh besaran ke nilai awal (SK 046/PL7/PI/2026 + ketetapan tambahan 2 Des 2026)?')) return
    setNilai(resetBesaran())
    toastSukses('Besaran dikembalikan ke nilai awal.')
  }
  const baris = (grup, kunci, label) => (
    <div className="besaran-baris" key={grup + '-' + kunci}>
      <label htmlFor={'bs-' + grup + '-' + kunci}>{label}</label>
      <InputRupiah id={'bs-' + grup + '-' + kunci} className="rp-kontrol"
        value={nilai[grup]?.[kunci] || 0} ariaLabel={'Besaran ' + label}
        onChange={(n) => ubah(grup, kunci, n)} />
    </div>
  )
  return (
    <section>
      <h1>Besaran Nilai Bantuan Publikasi</h1>
      <p className="lead">
        Atur besaran nilai bantuan untuk tiap jenis publikasi. Nilai yang tersimpan menjadi
        acuan estimasi nominal dan informasi plafon di seluruh aplikasi; SK yang sudah
        terbit tidak ikut berubah.
      </p>
      <section className="fu-seksi">
        <h2>Jurnal</h2>
        {BARIS_JURNAL.map(([kunci, label]) => baris('jurnal', kunci, label))}
        <p className="petunjuk">
          Besaran Scopus Q4, Sinta 1, dan Sinta 6 ditetapkan pada 2 Desember 2026.
          Peringkat DOAJ / bereputasi lainnya belum memakai besaran tetap sehingga
          estimasinya kosong.
        </p>
      </section>
      <section className="fu-seksi">
        <h2>Buku Ber-ISBN</h2>
        {BARIS_BUKU.map((jenis) => baris('buku', jenis, jenis))}
      </section>
      <section className="fu-seksi">
        <h2>Pengelola OJS</h2>
        {baris('ojs', 'min', 'Bantuan Penerbitan Jurnal Polnes')}
        {baris('ojs', 'maks', 'Bantuan Penerbitan Jurnal Polnes Terakreditasi')}
        <p className="petunjuk">
          Jurnal yang belum terakreditasi memakai besaran Bantuan Penerbitan Jurnal
          Polnes; jurnal yang sudah terakreditasi memakai besaran Bantuan Penerbitan
          Jurnal Polnes Terakreditasi. Nominal akhir per terbitan ditetapkan P3M.
        </p>
      </section>
      <section className="fu-seksi">
        <h2>Seminar / Prosiding</h2>
        <p className="petunjuk">
          Besaran bantuan seminar bersifat reimbursement sesuai biaya pendaftaran yang telah
          dibayarkan (bukti bayar resmi), sehingga tidak memakai besaran tetap dan tidak
          diatur pada halaman ini.
        </p>
      </section>
      <div className="aksi-row">
        <button type="button" className="btn primer" onClick={simpan}>Simpan Besaran</button>
        <button type="button" className="btn sekunder" onClick={kembalikan}>Kembalikan ke Nilai Awal</button>
      </div>
    </section>
  )
}
