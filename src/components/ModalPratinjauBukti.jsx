import { useEffect } from 'react'
import { urlPratinjauDrive } from '../utils/buktiDukung.js'

// Modal pratinjau Bukti Dukung (ikon mata): kepala tetap, isi
// dokumen mengisi ruang, kaki aksi tetap terlihat. Responsif
// desktop/tablet/smartphone (lembar bawah di smartphone).
export default function ModalPratinjauBukti({
  judul, namaBerkas, tautan, file, urlFile, muat, pesanKosong, onTutup, onCetak, onUnduh,
}) {
  useEffect(() => {
    const tutup = (e) => { if (e.key === 'Escape') onTutup() }
    document.addEventListener('keydown', tutup)
    return () => document.removeEventListener('keydown', tutup)
  }, [onTutup])
  const sematan = tautan ? urlPratinjauDrive(tautan) : null
  return (
    <div className="modal-latar" onClick={onTutup}>
      <div className="modal-kategori modal-bukti" role="dialog" aria-modal="true"
        aria-label={'Pratinjau Bukti Dukung: ' + judul} onClick={(e) => e.stopPropagation()}>
        <div className="modal-kategori-head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>Pratinjau Bukti Dukung</h2>
            <p className="petunjuk modal-bukti-sub">{judul}{namaBerkas ? ' · ' + namaBerkas : ''}</p>
          </div>
          <button type="button" className="modal-x" onClick={onTutup} aria-label="Tutup pratinjau" autoFocus>×</button>
        </div>
        <div className="modal-kategori-isi modal-bukti-isi">
          {tautan ? (
            sematan
              ? <iframe title={'Pratinjau tautan ' + tautan} src={sematan} className="modal-bukti-frame" />
              : <div className="modal-bukti-kosong">
                  <p>Pratinjau sematan tidak tersedia untuk tautan ini.</p>
                  <p className="petunjuk">Gunakan tombol Buka Tautan di bawah. Pastikan izin tautan disetel publik agar Tim Publikasi Ilmiah dapat memverifikasi.</p>
                </div>
          ) : muat ? (
            <div className="modal-bukti-kosong"><p>Memuat berkas…</p></div>
          ) : file ? (
            file.type === 'application/pdf'
              ? <iframe title={'Pratinjau ' + (namaBerkas || '')} src={urlFile} className="modal-bukti-frame" />
              : file.type.startsWith('image/')
                ? <img src={urlFile} alt={'Pratinjau ' + (namaBerkas || '')} className="modal-bukti-img" />
                : <div className="modal-bukti-kosong">
                    <p>Pratinjau tidak tersedia untuk jenis berkas ini.</p>
                    <p className="petunjuk">Nama berkas: <strong>{namaBerkas}</strong> — gunakan tombol Unduh untuk membukanya.</p>
                  </div>
          ) : (
            <div className="modal-bukti-kosong"><p>{pesanKosong}</p></div>
          )}
        </div>
        <div className="modal-kategori-kaki modal-sk-kaki">
          <span className="petunjuk modal-bukti-sub">{tautan ? 'Tautan Bukti' : 'Berkas Bukti Dukung'}</span>
          <div className="modal-sk-aksi">
            <button type="button" className="btn sekunder kecil" onClick={onTutup}>Tutup</button>
            {!tautan && onCetak && (
              <button type="button" className="btn sekunder kecil" onClick={onCetak} disabled={!file}>Cetak</button>
            )}
            {!tautan && onUnduh && (
              <button type="button" className="btn sekunder kecil" onClick={onUnduh} disabled={!file}>Unduh</button>
            )}
            {tautan && (
              <a className="btn primer kecil" href={tautan} target="_blank" rel="noopener noreferrer">Buka Tautan ↗</a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
