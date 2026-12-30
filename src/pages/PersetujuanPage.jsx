import { useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Kosong from '../components/Kosong.jsx'
import { estimasiNominal, formatRp } from './AdminUsulanPage.jsx'
import { toastGagal } from '../utils/toast.js'
import FilterUsulan, { saringUsulan } from '../components/FilterUsulan.jsx'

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
      {u.status === 'diterima' && !u.disetujuiKetua && (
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
      {u.status === 'ditolak' && (
        <p className="petunjuk" style={{ marginTop: 8 }}>
          Ditolak Ketua P3M{u.catatan ? ' — ' + u.catatan : '.'}
        </p>
      )}
    </div>
  )
}

// Tab status persetujuan Ketua, sejajar tab status Antrean Verifikasi.
// Lingkup halaman: usulan Diterima Tim Publikasi (menunggu/disetujui
// Ketua) dan usulan yang ditolak Ketua P3M (riwayat penolakan oleh
// Ketua), bukan penolakan pada tahap verifikasi.
const TAB_PERSETUJUAN = [
  { id: 'semua', label: 'Semua' },
  { id: 'menunggu', label: 'Menunggu Persetujuan' },
  { id: 'disetujui', label: 'Usulan Disetujui' },
  { id: 'ditolak', label: 'Usulan Ditolak' },
]
function ditolakKetua(u) {
  if (u.status !== 'ditolak') return false
  const riwayat = Array.isArray(u.riwayat) ? u.riwayat : []
  const terakhir = [...riwayat].reverse().find((r) => r.status === 'ditolak')
  const oleh = String(terakhir?.oleh || '')
  return /ketua|amiril/i.test(oleh) || /ketua p3m/i.test(String(u.catatan || ''))
}
function kelompokPersetujuan(u) {
  if (u.status === 'diterima' && u.disetujuiKetua) return 'disetujui'
  if (u.status === 'diterima') return 'menunggu'
  if (ditolakKetua(u)) return 'ditolak'
  return null
}

export default function PersetujuanPage({ usulan, onSetujui, onTolak, onDetail }) {
  const [tab, setTab] = useState('menunggu')
  const [cari, setCari] = useState('')
  const [tahun, setTahun] = useState('semua')
  const [jenis, setJenis] = useState('semua')
  const lingkup = usulan.filter((u) => kelompokPersetujuan(u) !== null)
  const usulanTab = tab === 'semua' ? lingkup : lingkup.filter((u) => kelompokPersetujuan(u) === tab)
  const tampil = saringUsulan(usulanTab, { cari, tahun, jenis })
  const pg = usePaginasi(tampil, { awal: 5, kunciReset: tab + '|' + cari + '|' + tahun + '|' + jenis })
  return (
    <div className="card">
      <h1>Persetujuan Usulan</h1>
      <p className="lead">Usulan berikut telah dinyatakan <strong>Diterima</strong> oleh Tim Publikasi Ilmiah dan menunggu persetujuan akhir Ketua P3M. Tab lain menampilkan usulan yang sudah disetujui atau ditolak Ketua P3M.</p>
      <div className="chip-row">
        {TAB_PERSETUJUAN.map((t) => (
          <button key={t.id} type="button" className={'chip' + (tab === t.id ? ' aktif' : '')} onClick={() => setTab(t.id)}>
            {t.label} ({t.id === 'semua' ? lingkup.length : lingkup.filter((u) => kelompokPersetujuan(u) === t.id).length})
          </button>
        ))}
      </div>
      <FilterUsulan daftar={usulanTab} cari={cari} setCari={setCari}
        tahun={tahun} setTahun={setTahun} jenis={jenis} setJenis={setJenis}
        jumlahTampil={tampil.length} />
      {tampil.length === 0 ? (
        <Kosong ikon="setuju"
          judul={usulanTab.length === 0 ? 'Tidak ada usulan pada tab ini' : 'Tidak ada usulan yang cocok dengan pencarian/filter'}
          deskripsi={usulanTab.length === 0
            ? 'Usulan berstatus Diterima dari Tim Publikasi Ilmiah akan muncul di sini untuk disetujui Ketua P3M.'
            : 'Coba ubah kata pencarian, tahun, atau jenis bantuan yang dipilih.'} />
      ) : (
        <>
          {pg.potong.map((u) => <BarisPersetujuan key={u.id} u={u} onSetujui={onSetujui} onTolak={onTolak} onDetail={onDetail} />)}
          <Paginasi pg={pg} satuan="usulan" />
        </>
      )}
    </div>
  )
}
