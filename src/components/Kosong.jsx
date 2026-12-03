import Ikon from './Ikon.jsx'

// Keadaan kosong yang seragam untuk seluruh aplikasi: kotak garis
// putus-putus dengan ikon, judul, dan penjelasan singkat. Varian
// "ringkas" dipakai di dalam sel tabel mode kartu.
export default function Kosong({ judul, deskripsi, ikon = 'daftar', ringkas = false }) {
  return (
    <div className={'kosong' + (ringkas ? ' ringkas' : '')} role="status">
      <span className="kosong-ikon"><Ikon nama={ikon} ukuran={ringkas ? 20 : 26} /></span>
      {judul && <h3>{judul}</h3>}
      {deskripsi && <p>{deskripsi}</p>}
    </div>
  )
}
