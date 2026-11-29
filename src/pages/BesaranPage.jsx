import { useState } from 'react'
import { ambilBesaran, simpanBesaran, resetBesaran } from '../services/anggaranService.js'
import InputRupiah from '../components/InputRupiah.jsx'
import { toastSukses } from '../utils/toast.js'

const BARIS_JURNAL = [
  ['Q1', 'Jurnal Internasional Bereputasi Scopus Q1'],
  ['Q2', 'Jurnal Internasional Bereputasi Scopus Q2'],
  ['Q3', 'Jurnal Internasional Bereputasi Scopus Q3'],
  ['Sinta 2', 'Jurnal Nasional Terakreditasi Sinta 2'],
  ['Sinta 3', 'Jurnal Nasional Terakreditasi Sinta 3'],
  ['Sinta 4', 'Jurnal Nasional Terakreditasi Sinta 4'],
  ['Sinta 5', 'Jurnal Nasional Terakreditasi Sinta 5'],
]
const BARIS_BUKU = ['Buku Ajar', 'Buku Monograf', 'Buku Referensi']

// Menu Besaran Nilai Bantuan (khusus Tim Publikasi Ilmiah): mengatur
// besaran nilai bantuan untuk tiap jenis publikasi. Nilai yang
// tersimpan menjadi acuan estimasi nominal pada Semua Usulan dan
// Persetujuan Ketua, serta informasi plafon pada jendela pilihan
// kategori yang dilihat pengusul. Nilai awal mengikuti SK 046/2026.
export default function BesaranPage() {
  const [nilai, setNilai] = useState(() => ambilBesaran())
  const ubah = (grup, kunci, n) => setNilai((v) => ({ ...v, [grup]: { ...v[grup], [kunci]: n } }))
  const simpan = () => {
    simpanBesaran(nilai)
    toastSukses('Besaran nilai bantuan berhasil disimpan dan berlaku sebagai acuan estimasi serta informasi plafon.')
  }
  const kembalikan = () => {
    if (!window.confirm('Kembalikan seluruh besaran ke nilai awal SK 046/PL7/PI/2026?')) return
    setNilai(resetBesaran())
    toastSukses('Besaran dikembalikan ke nilai awal SK 046.')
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
          Peringkat Q4, Sinta 1, dan Sinta 6 belum memiliki besaran terverifikasi pada
          SK 046 sehingga tidak ditampilkan dan estimasinya kosong.
        </p>
      </section>
      <section className="fu-seksi">
        <h2>Buku Ber-ISBN</h2>
        {BARIS_BUKU.map((jenis) => baris('buku', jenis, jenis))}
      </section>
      <section className="fu-seksi">
        <h2>Pengelola OJS</h2>
        {baris('ojs', 'min', 'Batas bawah per terbitan')}
        {baris('ojs', 'maks', 'Batas atas per terbitan')}
        <p className="petunjuk">Nominal akhir per terbitan ditetapkan P3M di antara kedua batas ini.</p>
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
        <button type="button" className="btn sekunder" onClick={kembalikan}>Kembalikan ke Nilai Awal SK 046</button>
      </div>
    </section>
  )
}
