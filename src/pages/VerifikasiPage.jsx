import { useMemo, useState } from 'react'
import { STATUS_USULAN } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { statusInfo } from '../data/akses.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Kosong from '../components/Kosong.jsx'
import { idDuplikatKuat } from '../utils/duplikat.js'
import { JENIS_BANTUAN, jenisBantuanDariUsulan } from '../services/anggaranService.js'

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

// Modal filter Jenis Bantuan khusus menu Antrean Verifikasi: daftar
// delapan jenis bantuan (sama seperti menu Anggaran/Rekap) dengan
// jumlah usulan pada tab status yang sedang aktif. Memilih satu
// jenis menutup modal dan menyaring daftar di bawahnya.
function ModalFilterJenisBantuan({ usulanStatus, terpilih, onPilih, onTutup }) {
  const hitung = (id) => usulanStatus.filter((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === id).length
  const baris = [
    { id: 'semua', label: 'Semua Jenis Bantuan', jumlah: usulanStatus.length },
    ...JENIS_BANTUAN.map((j) => ({ id: j.id, label: j.label, jumlah: hitung(j.id) })),
  ]
  const takTerklasifikasi = hitung('__lainnya')
  if (takTerklasifikasi > 0) baris.push({ id: '__lainnya', label: 'Tidak Terklasifikasi', jumlah: takTerklasifikasi })
  return (
    <div className="modal-latar" onClick={onTutup}>
      <div className="modal-kategori modal-filter-jenis" role="dialog" aria-modal="true"
        aria-labelledby="modal-filter-jenis-judul" onClick={(e) => e.stopPropagation()}>
        <div className="modal-kategori-head">
          <div style={{ flex: 1 }}>
            <h2 id="modal-filter-jenis-judul" className="filter-jenis-judul">Jenis Bantuan</h2>
            <p className="petunjuk">Pilih jenis bantuan untuk menyaring antrean verifikasi pada tab status ini.</p>
          </div>
          <button type="button" className="modal-x" onClick={onTutup} aria-label="Tutup" autoFocus>×</button>
        </div>
        <div className="filter-jenis-daftar">
          {baris.map((b) => (
            <button key={b.id} type="button"
              className={'filter-jenis-baris' + (terpilih === b.id ? ' aktif' : '')}
              aria-pressed={terpilih === b.id}
              onClick={() => { onPilih(b.id); onTutup() }}>
              <span>{b.label}</span>
              <span className="filter-jenis-jumlah">{b.jumlah}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function VerifikasiPage({ usulan, onUbahStatus, namaAdmin, onPeriksa }) {
  const [filter, setFilter] = useState('terkirim')
  const [jenis, setJenis] = useState('semua')
  const [modalJenis, setModalJenis] = useState(false)
  const usulanStatus = filter === 'semua' ? usulan : usulan.filter((u) => u.status === filter)
  const tampil = jenis === 'semua'
    ? usulanStatus
    : usulanStatus.filter((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === jenis)
  const labelJenis = jenis === 'semua'
    ? 'Semua Jenis Bantuan'
    : jenis === '__lainnya'
      ? 'Tidak Terklasifikasi'
      : (JENIS_BANTUAN.find((j) => j.id === jenis)?.label || jenis)
  const duplikatKuat = useMemo(() => idDuplikatKuat(usulan), [usulan])
  const pg = usePaginasi(tampil, { awal: 5, kunciReset: filter + '|' + jenis })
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
        <button type="button" className={'chip' + (jenis !== 'semua' ? ' aktif' : '')}
          onClick={() => setModalJenis(true)} aria-haspopup="dialog">
          Filter Jenis Bantuan: {labelJenis} ({tampil.length}) ▾
        </button>
      </div>
      {modalJenis && (
        <ModalFilterJenisBantuan usulanStatus={usulanStatus} terpilih={jenis}
          onPilih={setJenis} onTutup={() => setModalJenis(false)} />
      )}
      {tampil.length === 0 ? (
        <Kosong ikon="periksa"
          judul={jenis === 'semua' ? 'Tidak ada usulan pada status ini' : 'Tidak ada usulan pada jenis bantuan ini'}
          deskripsi="Usulan yang masuk dan hasil verifikasi akan tampil di sini sesuai status dan jenis bantuan yang dipilih." />
      ) : (
        <>
          {pg.potong.map((u) => <BarisVerifikasi key={u.id} u={u} onUbahStatus={onUbahStatus} namaAdmin={namaAdmin} onPeriksa={onPeriksa} duplikatKuat={duplikatKuat.has(u.id)} />)}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
