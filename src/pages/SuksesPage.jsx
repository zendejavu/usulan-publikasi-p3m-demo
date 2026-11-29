import { useEffect, useState } from 'react'
import { FIELD_PER_KATEGORI } from '../data/skema.js'
import { ambilBerkas } from '../utils/berkasCache.js'
import { adalahTautanBukti } from '../utils/buktiDukung.js'

const tanpaPrefiks = (label) => String(label || '').replace(/^\[[^\]]+\]\s*/, '')

// Mencetak sebuah URL (blob PDF/gambar) melalui iframe tersembunyi.
function cetakUrl(url) {
  const ifr = document.createElement('iframe')
  ifr.style.display = 'none'
  ifr.src = url
  ifr.onload = () => setTimeout(() => {
    try { ifr.contentWindow.focus(); ifr.contentWindow.print() } catch { window.open(url, '_blank') }
  }, 300)
  document.body.appendChild(ifr)
  setTimeout(() => ifr.remove(), 60000)
}

// Setelah form selesai dikirim, halaman ini menampilkan SATU file PDF
// Surat Pernyataan Bantuan Publikasi Ilmiah 2026 yang sudah terisi dari
// data pengusul (sesuai kategori), lengkap dengan ID Dokumen + kode QR
// verifikasi di dalam PDF-nya. PDF dapat diunduh dari tombol di bawah
// pratinjau.
export default function SuksesPage({ hasil, data, onBaru, onBeranda }) {
  const [urlPdf, setUrlPdf] = useState('')
  const [namaFile, setNamaFile] = useState('Surat_Pernyataan_2026.pdf')
  const [gagalPdf, setGagalPdf] = useState(false)

  // jsPDF dimuat malas (dynamic import) agar bundle utama SPA tetap ringan;
  // generator hanya dibutuhkan setelah usulan terkirim.
  useEffect(() => {
    let aktif = true
    let url = ''
    Promise.all([import('../data/suratPernyataan.js'), import('../utils/generateSuratPdf.js')])
      .then(([mSurat, mPdf]) => {
        if (!aktif) return
        const surat = mSurat.bangunSurat(data)
        const pdf = mPdf.generateSuratPdf(surat, data.idDokumen || '-')
        url = URL.createObjectURL(pdf.blob)
        setNamaFile(pdf.namaFile)
        setUrlPdf(url)
      })
      .catch(() => { if (aktif) setGagalPdf(true) })
    return () => { aktif = false; if (url) URL.revokeObjectURL(url) }
  }, [data])

  const fieldsBerkas = (FIELD_PER_KATEGORI[data.kategoriId] || []).filter((f) => f.type === 'file')
  const cetakSurat = () => { if (urlPdf) cetakUrl(urlPdf) }
  const cetakBerkas = (namaField) => {
    const berkas = ambilBerkas(namaField)
    if (!berkas) return
    const u = URL.createObjectURL(berkas)
    cetakUrl(u)
    setTimeout(() => URL.revokeObjectURL(u), 60000)
  }

  return (
    <div className="card sukses">
      <div className="sukses-badge">{'✓'}</div>
      <h1>Usulan Terkirim</h1>
      <p>Terima kasih. Usulan Bantuan Publikasi Ilmiah Anda telah diterima P3M POLNES.</p>
      <table className="ringkasan">
        <tbody>
          <tr><th>Nomor Registrasi</th><td>{hasil.nomorRegistrasi}</td></tr>
          <tr><th>Status</th><td>{hasil.status}</td></tr>
          <tr><th>Nama Pengusul</th><td>{data.namaLengkap || '-'}</td></tr>
          <tr><th>Kategori</th><td>{data.kategori || '-'}</td></tr>
          <tr><th>Email Institusi</th><td>{data.email || '-'}</td></tr>
          <tr><th>ID Dokumen Surat Pernyataan</th><td><span className="id-dokumen">{data.idDokumen || '-'}</span></td></tr>
        </tbody>
      </table>

      <h2>Surat Pernyataan Bantuan Publikasi Ilmiah 2026 (PDF)</h2>
      <p>
        Berikut 1 file PDF Surat Pernyataan sesuai kategori Anda, telah terisi otomatis
        dari data yang Anda input. Pada bagian bawah surat tercantum <strong>ID Dokumen</strong> dan
        <strong> kode QR</strong> - pindai kode QR untuk memeriksa ID dokumen tersebut.
        Unduh, cetak, tandatangani di atas materai 10.000, lalu sampaikan ke P3M POLNES.
      </p>
      {gagalPdf ? (
        <p className="error-text">PDF Surat Pernyataan gagal dibuat di peramban ini. Hubungi Admin P3M dengan ID Dokumen di atas.</p>
      ) : urlPdf ? (
        <>
          <iframe className="pdf-preview" src={urlPdf} title="Pratinjau PDF Surat Pernyataan" />
          <p className="petunjuk">Bila pratinjau di atas tampil kosong atau hitam, peramban/perangkat Anda tidak memiliki penampil PDF bawaan — gunakan tombol <strong>Unduh PDF Surat Pernyataan</strong> di bawah untuk membuka berkasnya.</p>
          <div className="surat-actions">
            <a className="btn primer" href={urlPdf} download={namaFile}>
              Unduh PDF Surat Pernyataan
            </a>
          </div>
        </>
      ) : (
        <p className="petunjuk">Sedang membuat PDF Surat Pernyataan Anda...</p>
      )}

      <h2>Dokumen yang Perlu Dicetak untuk Disetor ke Kantor P3M</h2>
      <p>
        Selain menandatangani Surat Pernyataan, cetak seluruh bukti dukung usulan Anda berikut ini
        dan setor bundel cetaknya ke Kantor P3M POLNES. Gunakan tombol <strong>Cetak</strong> pada
        setiap dokumen untuk mencetaknya langsung dari halaman ini.
      </p>
      <ul className="pv-cek">
        <li>
          <span className="pv-cek-ikon isi" aria-hidden="true">✓</span>
          <span className="pv-cek-teks">
            <strong>Surat Pernyataan Bantuan Publikasi Ilmiah 2026</strong>
            <small>{namaFile} — cetak, lalu tandatangani di atas materai 10.000</small>
          </span>
          <button type="button" className="btn sekunder kecil" disabled={!urlPdf} onClick={cetakSurat}>Cetak</button>
        </li>
        {fieldsBerkas.map((f) => {
          const nama = String(data[f.name] || '').trim()
          const tautan = !!nama && adalahTautanBukti(nama, data[f.name + '_mode'])
          const siapCetak = !!ambilBerkas(f.name)
          return (
            <li key={f.name}>
              <span className={'pv-cek-ikon' + (nama ? ' isi' : '')} aria-hidden="true">{nama ? '✓' : '○'}</span>
              <span className="pv-cek-teks">
                <strong>{tanpaPrefiks(f.label)}{tautan && <span className="pv-lencana">Tautan Bukti</span>}</strong>
                <small>{nama || 'Tidak ada berkas terlampir'}</small>
              </span>
              {tautan ? (
                <a className="btn sekunder kecil" href={nama} target="_blank" rel="noopener noreferrer">Buka Tautan ↗</a>
              ) : (
                <button type="button" className="btn sekunder kecil" disabled={!nama || !siapCetak}
                  title={!nama ? 'Dokumen ini tidak dilampirkan pada usulan' : !siapCetak ? 'Berkas diunggah pada sesi sebelumnya sehingga tidak tersimpan untuk dicetak dari halaman ini' : ''}
                  onClick={() => cetakBerkas(f.name)}>Cetak</button>
              )}
            </li>
          )
        })}
      </ul>
      <p className="petunjuk">
        Tombol Cetak aktif untuk berkas yang diunggah pada sesi ini; dokumen berbentuk tautan dibuka melalui tombol Buka Tautan. Bila sebuah tombol tidak aktif
        karena berkas diunggah pada sesi sebelumnya, cetak berkas tersebut dari salinan yang tersimpan
        di perangkat Anda — nama berkasnya tercantum pada daftar di atas.
      </p>

      <h2>Langkah Berikutnya</h2>
      <p className="lead">
        Usulan Anda kini masuk antrean proses P3M POLNES dengan status <strong>Menunggu Verifikasi</strong>.
        Proses selanjutnya berjalan bertahap: Admin P3M memeriksa kelengkapan administrasi dan bukti
        dukung Anda; bila ditemukan kekurangan, usulan dikembalikan dengan status <strong>Usulan
        Diperbaiki</strong> dan Anda menerima pemberitahuan melalui WhatsApp untuk melengkapinya.
        Usulan yang memenuhi syarat diteruskan kepada Ketua P3M untuk persetujuan, kemudian diterbitkan
        SK Direktur per batch, dan terakhir dana bantuan dicairkan melalui Bagian Keuangan. Anda dapat
        memantau posisi usulan Anda kapan saja pada Timeline &amp; Transparansi Proses di Beranda atau
        halaman Usulan Saya.
      </p>
      <ol className="langkah-list">
        <li>Pengajuan usulan — selesai, usulan Anda telah terkirim dan teregistrasi.</li>
        <li>Verifikasi Admin P3M — pemeriksaan kelengkapan administrasi dan bukti dukung.</li>
        <li>Perbaikan oleh pengusul — hanya bila Admin P3M meminta perbaikan berkas.</li>
        <li>Persetujuan Ketua P3M.</li>
        <li>Penerbitan SK Direktur (per batch).</li>
        <li>Pencairan dana bantuan melalui Bagian Keuangan.</li>
      </ol>
      <div className="aksi-row">
        {onBeranda && <button type="button" className="btn primer" onClick={onBeranda}>Kembali ke Beranda</button>}
        <button type="button" className="btn sekunder" onClick={onBaru}>Isi Usulan Baru</button>
      </div>
    </div>
  )
}
