import { useEffect } from 'react'
import { KATEGORI, FIELD_PER_KATEGORI } from '../data/skema.js'
import { teksPlafon } from '../services/anggaranService.js'

// Modal "Plafon & Syarat per Kategori" — tampil otomatis saat pengusul
// membuka menu Buat Usulan Baru (formulir baru), sebelum mulai mengisi.
// Memuat plafon terverifikasi SK Bantuan Publikasi No. 046/PL7/PI/2026,
// daftar berkas wajib per kategori, dan ketentuan No. 16 untuk Jurnal.
// Memilih kategori menutup modal dan membuka formulir dengan kategori
// tersebut sudah terpilih; menutup modal (tombol ×, tombol Lewati,
// klik latar, atau tombol Escape) membuka formulir tanpa pilihan awal.

const tanpaPrefiks = (label) => String(label || '').replace(/^\[[^\]]+\]\s*/, '')

// Ketentuan SK 046/PL7/PI/2026 butir No. 16 yang relevan untuk Jurnal.
const SYARAT_SK_JURNAL = [
  'Surat Pernyataan bermeterai (butir A)',
  'DOI aktif, artikel telah terbit di laman SINTA, dan pengusul sebagai corresponding author (butir E)',
  'Bukti hasil Turnitin/iThenticate (butir H)',
  'Bukti hasil review/korespondensi dengan jurnal (butir I)',
]

export default function ModalKategori({ onPilih, onTutup }) {
  useEffect(() => {
    const awal = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const tombol = (e) => { if (e.key === 'Escape') onTutup() }
    window.addEventListener('keydown', tombol)
    return () => {
      document.body.style.overflow = awal
      window.removeEventListener('keydown', tombol)
    }
  }, [onTutup])

  return (
    <div className="modal-latar" onClick={onTutup}>
      <div className="modal-kategori" role="dialog" aria-modal="true"
        aria-labelledby="modal-kategori-judul" onClick={(e) => e.stopPropagation()}>
        <div className="modal-kategori-head">
          <div>
            <h2 id="modal-kategori-judul">Plafon &amp; Syarat per Kategori</h2>
            <p className="petunjuk">
              Plafon bantuan sesuai SK Bantuan Publikasi No. 046/PL7/PI/2026. Pilih kategori
              untuk memulai — kategori masih dapat diganti pada Langkah 2 formulir.
            </p>
          </div>
          <button type="button" className="modal-x" onClick={onTutup} aria-label="Tutup">×</button>
        </div>
        <div className="modal-kategori-isi">
          <div className="plafon-grid">
            {KATEGORI.map((k) => (
              <div key={k.id} className="plafon-card">
                <h3>{k.label}</h3>
                <p className="plafon-desk">{k.deskripsi}</p>
                <div className="plafon-nilai">{teksPlafon(k.id) || k.plafon}</div>
                <span className="plafon-judul-kecil">Berkas Wajib</span>
                <ul className="plafon-syarat">
                  {(FIELD_PER_KATEGORI[k.id] || []).filter((f) => f.type === 'file').map((f) => (
                    <li key={f.name}>{tanpaPrefiks(f.label)}</li>
                  ))}
                </ul>
                {k.id === 'jurnal' && (
                  <>
                    <span className="plafon-judul-kecil">Ketentuan SK 046 No. 16</span>
                    <ul className="plafon-syarat">
                      {SYARAT_SK_JURNAL.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </>
                )}
                <button type="button" className="btn primer kecil" onClick={() => onPilih(k.id)}>
                  Pilih Kategori Ini
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-kategori-kaki">
          <p className="petunjuk">Siapkan berkas wajib sebelum mengisi agar usulan dapat langsung dikirim. Untuk setiap bukti dukung, pilih Unggah Berkas (PDF/gambar, maks. 10 MB) atau masukkan Tautan Bukti Dukung (mis. Google Drive) yang dapat diakses.</p>
          <button type="button" className="btn sekunder" onClick={onTutup}>Lewati — Isi Formulir Dulu</button>
        </div>
      </div>
    </div>
  )
}
