import { useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Kosong from '../components/Kosong.jsx'
import { estimasiNominal, formatRp } from './AdminUsulanPage.jsx'
import { toastGagal } from '../utils/toast.js'

// Halaman Ketua P3M: persetujuan akhir atas usulan yang sudah
// dinyatakan Diterima oleh Tim Publikasi Ilmiah. Usulan yang disetujui Ketua
// siap diproses ke penerbitan SK Direktur.
function BarisPersetujuan({ u, onSetujui, onTolak, onDetail }) {
  const [catatan, setCatatan] = useState('')
  const est = estimasiNominal(u)
  return (
    <div className="usulan-item">
      <h3>{u.judul}</h3>
      <div className="usulan-meta">
        <span>No. {u.nomor}</span>
        <span>{u.nama} ({u.email})</span>
        <span>{u.kategori || '-'}</span>
        <span>Masuk {formatTanggalId(String(u.dibuat).slice(0, 10))}</span>
        {est ? <span>Estimasi bantuan {formatRp(est)}</span> : null}
      </div>
      <StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} />
      {!u.disetujuiKetua && (
        <div className="verif-kontrol" style={{ marginTop: 10 }}>
          <button type="button" className="btn sekunder kecil" onClick={() => onDetail && onDetail(u)}>Lihat Detail</button>
          <button type="button" className="btn primer kecil" onClick={() => onSetujui(u.id)}>Setujui</button>
          <input type="text" placeholder="Alasan penolakan (wajib bila ditolak)" aria-label="Alasan penolakan (wajib bila ditolak)"
            value={catatan} onChange={(e) => setCatatan(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
          <button type="button" className="btn sekunder kecil"
            onClick={() => { if (!catatan.trim()) { toastGagal('Isi alasan penolakan terlebih dahulu — wajib agar pengusul mengetahui perbaikan yang diperlukan.'); return } onTolak(u.id, catatan) }}>Tolak</button>
        </div>
      )}
      {u.disetujuiKetua && (
        <p className="petunjuk" style={{ marginTop: 8 }}>
          Disetujui Ketua P3M pada {formatTanggalId(u.tanggalKetua)} - siap diproses ke penerbitan SK Direktur.
        </p>
      )}
    </div>
  )
}

export default function PersetujuanPage({ usulan, onSetujui, onTolak, onDetail }) {
  const pg = usePaginasi(usulan, { awal: 5 })
  return (
    <div className="card">
      <h1>Persetujuan Usulan</h1>
      <p className="lead">Usulan berikut telah dinyatakan <strong>Diterima</strong> oleh Tim Publikasi Ilmiah dan menunggu persetujuan akhir Ketua P3M.</p>
      {usulan.length === 0 ? (
        <Kosong ikon="setuju" judul="Belum ada yang menunggu persetujuan" deskripsi="Usulan berstatus Diterima dari Tim Publikasi Ilmiah akan muncul di sini untuk disetujui." />
      ) : (
        <>
          {pg.potong.map((u) => <BarisPersetujuan key={u.id} u={u} onSetujui={onSetujui} onTolak={onTolak} onDetail={onDetail} />)}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
