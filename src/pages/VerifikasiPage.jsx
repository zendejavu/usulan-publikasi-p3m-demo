import { useMemo, useState } from 'react'
import { STATUS_USULAN } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { statusInfo } from '../data/akses.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Kosong from '../components/Kosong.jsx'
import { idDuplikatKuat } from '../utils/duplikat.js'
import FilterUsulan, { saringUsulan } from '../components/FilterUsulan.jsx'

// Halaman Tim Publikasi Ilmiah: verifikasi usulan yang masuk. Admin menetapkan
// status Diterima / Diperbaiki / Ditolak beserta catatan untuk
// pengusul. Draft milik pengusul tidak tampil di halaman ini.
function BarisVerifikasi({ u, onUbahStatus, namaAdmin, onPeriksa, duplikatKuat }) {
  const [status, setStatus] = useState(u.status === 'terkirim' ? 'diterima' : u.status)
  const [catatan, setCatatan] = useState(u.catatan || '')
  const [tersimpan, setTersimpan] = useState(null)
  function simpanVerifikasi() {
    onUbahStatus(u.id, status, catatan)
    setTersimpan({ status, catatan })
  }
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
      {duplikatKuat && (
        <span className="pa-pill pa-amber" title="Ada usulan lain dengan judul/DOI/ISBN sangat mirip — periksa sebelum memutuskan">
          Kemungkinan duplikat
        </span>
      )}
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
          <span className="wa-note">Hasil verifikasi tersimpan. Pengusul dapat melihat hasilnya pada menu Usulan Saya dan Riwayat Usulan.</span>
        </div>
      )}
    </div>
  )
}

export default function VerifikasiPage({ usulan, onUbahStatus, namaAdmin, onPeriksa }) {
  const [filter, setFilter] = useState('terkirim')
  const [cari, setCari] = useState('')
  const [tahun, setTahun] = useState('semua')
  const [jenis, setJenis] = useState('semua')
  const usulanStatus = filter === 'semua' ? usulan : usulan.filter((u) => u.status === filter)
  const tampil = saringUsulan(usulanStatus, { cari, tahun, jenis })
  const duplikatKuat = useMemo(() => idDuplikatKuat(usulan), [usulan])
  const pg = usePaginasi(tampil, { awal: 5, kunciReset: filter + '|' + cari + '|' + tahun + '|' + jenis })
  return (
    <div className="card">
      <h1>Verifikasi Usulan</h1>
      <p className="lead">Periksa kelengkapan berkas setiap usulan, lalu tetapkan statusnya. Pengusul melihat status dan catatan ini pada menu Usulan Saya dan Beranda. Pengusul melihat status dan catatan ini pada menu Usulan Saya, Beranda, dan Riwayat Usulan - sebagai transparansi proses usulan publikasi.</p>
      <div className="chip-row">
        <button type="button" className={'chip' + (filter === 'semua' ? ' aktif' : '')} onClick={() => setFilter('semua')}>Semua ({usulan.length})</button>
        {STATUS_USULAN.filter((s) => s.id !== 'draft').map((s) => (
          <button key={s.id} type="button" className={'chip' + (filter === s.id ? ' aktif' : '')} onClick={() => setFilter(s.id)}>
            {s.label} ({usulan.filter((u) => u.status === s.id).length})
          </button>
        ))}
      </div>
      <FilterUsulan daftar={usulanStatus} cari={cari} setCari={setCari}
        tahun={tahun} setTahun={setTahun} jenis={jenis} setJenis={setJenis}
        jumlahTampil={tampil.length} />
      {tampil.length === 0 ? (
        <Kosong ikon="periksa"
          judul={usulanStatus.length === 0 ? 'Tidak ada usulan pada status ini' : 'Tidak ada usulan yang cocok dengan pencarian/filter'}
          deskripsi="Usulan yang masuk dan hasil verifikasi akan tampil di sini sesuai status, pencarian, tahun, dan jenis bantuan yang dipilih." />
      ) : (
        <>
          {pg.potong.map((u) => <BarisVerifikasi key={u.id} u={u} onUbahStatus={onUbahStatus} namaAdmin={namaAdmin} onPeriksa={onPeriksa} duplikatKuat={duplikatKuat.has(u.id)} />)}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
