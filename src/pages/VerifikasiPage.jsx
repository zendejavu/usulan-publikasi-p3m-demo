import { useState } from 'react'
import { STATUS_USULAN } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { statusInfo } from '../data/akses.js'
import { buatPesanVerifikasi, buatTautanWa } from '../utils/whatsapp.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'

// Halaman Tim Publikasi Ilmiah: verifikasi usulan yang masuk. Admin menetapkan
// status Diterima / Diperbaiki / Ditolak beserta catatan untuk
// pengusul. Draft milik pengusul tidak tampil di halaman ini.
function BarisVerifikasi({ u, onUbahStatus, namaAdmin, onPeriksa }) {
  const [status, setStatus] = useState(u.status === 'terkirim' ? 'diterima' : u.status)
  const [catatan, setCatatan] = useState(u.catatan || '')
  const [tersimpan, setTersimpan] = useState(null)
  const nomorWa = u.data?.nomorHp || ''
  function simpanVerifikasi() {
    onUbahStatus(u.id, status, catatan)
    setTersimpan({ status, catatan })
  }
  const tautanWa = tersimpan
    ? buatTautanWa(nomorWa, buatPesanVerifikasi(u, statusInfo(tersimpan.status).label, tersimpan.catatan, namaAdmin))
    : ''
  return (
    <div className="usulan-item">
      <h3>{u.judul}</h3>
      <div className="usulan-meta">
        <span>No. {u.nomor}</span>
        <span>{u.nama} ({u.email})</span>
        <span>{u.kategori || '-'}</span>
        <span>Masuk {formatTanggalId(String(u.dibuat).slice(0, 10))}</span>
      </div>
      <StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} />
      <div className="verif-kontrol" style={{ marginTop: 10 }}>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status verifikasi">
          <option value="diterima">Usulan Diterima</option>
          <option value="diperbaiki">Usulan Diperbaiki</option>
          <option value="ditolak">Usulan Ditolak</option>
          <option value="terkirim">Menunggu Verifikasi</option>
        </select>
        <input type="text" placeholder="Catatan untuk pengusul (wajib bila Diperbaiki/Ditolak)"
          value={catatan} onChange={(e) => setCatatan(e.target.value)} aria-label="Catatan verifikasi untuk pengusul" style={{ flex: 1, minWidth: 220 }} />
        <button type="button" className="btn primer kecil" onClick={simpanVerifikasi}>Simpan Verifikasi</button>
        {onPeriksa && <button type="button" className="btn sekunder kecil" onClick={() => onPeriksa(u.id)}>Periksa / Verifikasi (Split-Screen)</button>}
      </div>
      {tersimpan && (
        <div className="aksi-row">
          {tautanWa ? (
            <a className="btn wa kecil" href={tautanWa} target="_blank" rel="noreferrer">
              Kirim Bukti Verifikasi via WhatsApp ke Pengusul
            </a>
          ) : (
            <span className="wa-note">Nomor WhatsApp pengusul belum tersedia - notifikasi WA tidak dapat dikirim.</span>
          )}
          <span className="wa-note">Hasil verifikasi tersimpan. Kirim bukti ini ke WhatsApp pengusul sebagai transparansi proses usulan.</span>
        </div>
      )}
    </div>
  )
}

export default function VerifikasiPage({ usulan, onUbahStatus, namaAdmin, onPeriksa }) {
  const [filter, setFilter] = useState('terkirim')
  const tampil = filter === 'semua' ? usulan : usulan.filter((u) => u.status === filter)
  const pg = usePaginasi(tampil, { awal: 5, kunciReset: filter })
  return (
    <div className="card">
      <h1>Verifikasi Usulan</h1>
      <p className="lead">Periksa kelengkapan berkas setiap usulan, lalu tetapkan statusnya. Pengusul melihat status dan catatan ini pada menu Usulan Saya dan Beranda. Setelah verifikasi disimpan, kirimkan buktinya ke WhatsApp pengusul melalui tombol yang muncul - sebagai transparansi proses usulan publikasi.</p>
      <div className="chip-row">
        <button type="button" className={'chip' + (filter === 'semua' ? ' aktif' : '')} onClick={() => setFilter('semua')}>Semua ({usulan.length})</button>
        {STATUS_USULAN.filter((s) => s.id !== 'draft').map((s) => (
          <button key={s.id} type="button" className={'chip' + (filter === s.id ? ' aktif' : '')} onClick={() => setFilter(s.id)}>
            {s.label} ({usulan.filter((u) => u.status === s.id).length})
          </button>
        ))}
      </div>
      {tampil.length === 0 ? (
        <p className="petunjuk">Tidak ada usulan pada status ini.</p>
      ) : (
        <>
          {pg.potong.map((u) => <BarisVerifikasi key={u.id} u={u} onUbahStatus={onUbahStatus} namaAdmin={namaAdmin} onPeriksa={onPeriksa} />)}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
