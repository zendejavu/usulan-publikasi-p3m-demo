import { daftarNomorHalaman } from '../utils/paginasi.js'

// Bilah kontrol paginasi bergaya DataTables: keterangan rentang
// baris ("Menampilkan 1–10 dari 96 usulan"), pemilih jumlah baris per
// halaman, dan navigasi halaman (pertama, sebelumnya, nomor halaman,
// berikutnya, terakhir). Nilai state berasal dari usePaginasi().
export default function Paginasi({ pg, satuan = 'usulan', opsiBaris = [5, 10, 25, 50] }) {
  if (!pg || pg.total === 0) return null
  const nomor = daftarNomorHalaman(pg.totalHalaman, pg.halaman)
  return (
    <div className="pgn-bar">
      <span className="pgn-info" aria-live="polite">
        Menampilkan {pg.dari}–{pg.sampai} dari {pg.total} {satuan}
      </span>
      <label className="pgn-per">
        Baris per halaman
        <select value={pg.perHalaman} onChange={(e) => pg.setPerHalaman(Number(e.target.value))}
          aria-label="Jumlah baris per halaman">
          {opsiBaris.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <nav className="pgn-nav" aria-label="Navigasi halaman daftar">
        <button type="button" className="pgn-btn" disabled={pg.halaman <= 1}
          onClick={() => pg.setHalaman(1)} aria-label="Halaman pertama" title="Halaman pertama">«</button>
        <button type="button" className="pgn-btn" disabled={pg.halaman <= 1}
          onClick={() => pg.setHalaman(pg.halaman - 1)} aria-label="Halaman sebelumnya" title="Halaman sebelumnya">‹</button>
        {nomor.map((n, i) => (n === '…'
          ? <span key={'celah-' + i} className="pgn-elipsis" aria-hidden="true">…</span>
          : (
            <button key={n} type="button" className={'pgn-btn' + (n === pg.halaman ? ' aktif' : '')}
              onClick={() => pg.setHalaman(n)} aria-label={'Halaman ' + n}
              aria-current={n === pg.halaman ? 'page' : undefined}>{n}</button>
          )))}
        <button type="button" className="pgn-btn" disabled={pg.halaman >= pg.totalHalaman}
          onClick={() => pg.setHalaman(pg.halaman + 1)} aria-label="Halaman berikutnya" title="Halaman berikutnya">›</button>
        <button type="button" className="pgn-btn" disabled={pg.halaman >= pg.totalHalaman}
          onClick={() => pg.setHalaman(pg.totalHalaman)} aria-label="Halaman terakhir" title="Halaman terakhir">»</button>
      </nav>
    </div>
  )
}
